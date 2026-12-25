Taken on the final names as they stood before the settling and copy passes; the trees and keys beside this file are newer.

# Findability: results

Agents standing in for people. This is a stress test of the labels, **not user research**: it says which names mislead a reader of words, not what designers do. Written by `scripts/copy-audit/findability.ts`; the method and its limits are in [README.md](README.md).

9 runs: before-es 3, after-es 3, after-en 3. One answer weighs 33 points in a task of the tree with fewest runs, so a small difference in one task is noise. n counts answers; an answer that is missing or names no line of the tree counts as a miss.

## Totals

| tree | tasks | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | all | 105 | 87 % | 64 % | 9 % | 3 % | 51 % | 49 % | 0 % | 0 % |
| before-es | changed by the audit | 96 | 88 % | 65 % | 7 % | 3 % | 50 % | 50 % | 0 % | 0 % |
| before-es | controls | 9 | 78 % | 56 % | 22 % | 0 % | 67 % | 33 % | 0 % | 0 % |
| before-es | without ‡ | 96 | 85 % | 66 % | 9 % | 3 % | 53 % | 47 % | 0 % | 0 % |
| after-es | all | 105 | 90 % | 76 % | 4 % | 4 % | 70 % | 30 % | 0 % | 1 % |
| after-es | changed by the audit | 96 | 89 % | 75 % | 4 % | 4 % | 71 % | 29 % | 0 % | 1 % |
| after-es | controls | 9 | 100 % | 89 % | 0 % | 0 % | 56 % | 44 % | 0 % | 0 % |
| after-es | without ‡ | 96 | 90 % | 76 % | 4 % | 3 % | 70 % | 30 % | 0 % | 0 % |
| after-en | all | 105 | 95 % | 77 % | 0 % | 3 % | 62 % | 36 % | 2 % | 0 % |
| after-en | changed by the audit | 96 | 95 % | 78 % | 0 % | 3 % | 61 % | 36 % | 2 % | 0 % |
| after-en | controls | 9 | 100 % | 67 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % |
| after-en | without ‡ | 96 | 96 % | 78 % | 0 % | 2 % | 65 % | 33 % | 2 % | 0 % |

Second hits and right mode count only answers whose first choice missed. ‡: today the most direct target has a name only for assistive technology, or none, so what the tree gains may not show on screen. Controls are the tasks whose target has the same words in the same place before and after: they should not change.

### By model

| tree | model | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | haiku | 35 | 80 % | 57 % | 11 % | 3 % | 31 % | 69 % | 0 % | 0 % |
| before-es | opus | 35 | 94 % | 74 % | 3 % | 0 % | 80 % | 20 % | 0 % | 0 % |
| before-es | sonnet | 35 | 86 % | 60 % | 11 % | 6 % | 43 % | 57 % | 0 % | 0 % |
| after-es | haiku | 35 | 80 % | 66 % | 6 % | 6 % | 51 % | 49 % | 0 % | 3 % |
| after-es | opus | 35 | 91 % | 83 % | 6 % | 6 % | 83 % | 17 % | 0 % | 0 % |
| after-es | sonnet | 35 | 97 % | 80 % | 0 % | 0 % | 74 % | 26 % | 0 % | 0 % |
| after-en | haiku | 35 | 91 % | 69 % | 0 % | 9 % | 23 % | 71 % | 6 % | 0 % |
| after-en | opus | 35 | 97 % | 86 % | 0 % | 0 % | 83 % | 17 % | 0 % | 0 % |
| after-en | sonnet | 35 | 97 % | 77 % | 0 % | 0 % | 80 % | 20 % | 0 % | 0 % |

## before-es → after-es

First hits: 87 % → 90 % (+3 points). Better in 4 tasks, worse in 2, the same in 29.

### Worse in after-es

| task | asked | before-es | after-es | where they went in after-es |
| --- | --- | --- | --- | --- |
| t03 ‡ | Hay un hueco entre la A y la V: acerca esas dos. | 100 % | 67 % | Espaciado y kerning › (panel lateral, sin nombre) › Pares de kerning (1) |
| t12 | Afina los trazos finos sin tocar los gruesos. | 100 % | 67 % | Parámetros › Grosor y contraste › Grosor del asta (1) |

### Better in after-es

| task | asked | before-es | after-es |
| --- | --- | --- | --- |
| t07 (control) | Dijiste que sí a lo que hizo el asistente con la g y ahora te arrepientes: da marcha atrás. | 33 % | 100 % |
| t18 | Que el laboratorio se ocupe de las parejas difíciles, como Ty o Wa, sin que las toques una a una. | 67 % | 100 % |
| t17 | Todo se ve apretado: deja entrar más aire alrededor de todas las letras a la vez. | 67 % | 100 % |
| t19 | La l choca con lo que tiene antes: dale más aire ahí. El resto del alfabeto está bien. | 33 % | 67 % |

## after-en → after-es

First hits: 95 % → 90 % (-6 points). Better in 0 tasks, worse in 5, the same in 30.

### Worse in after-es

| task | asked | after-en | after-es | where they went in after-es |
| --- | --- | --- | --- | --- |
| t20 | La m es demasiado ancha al lado de las otras: estréchala en cada versión, sin tocar las demás letras. | 100 % | 33 % | Editor de glifo › ancho de avance 574 · 67 / 67 (1); Parámetros › Glifo n › Ancho de avance (1) |
| t12 | Afina los trazos finos sin tocar los gruesos. | 100 % | 67 % | Parámetros › Grosor y contraste › Grosor del asta (1) |
| t19 | La l choca con lo que tiene antes: dale más aire ahí. El resto del alfabeto está bien. | 100 % | 67 % | Lista de glifos › Buscar glifo (1) |
| t34 | El laboratorio no para de quejarse de que se lee mal: dile que esta es solo para carteles. | 100 % | 67 % | Agentes › Objetivo, por ejemplo «más legible a 12 px sin perder carácter» (1) |
| t26 | No te gusta la g que hizo el laboratorio: descártala y hazla tú, punto a punto. | 67 % | 33 % | Glifos › Quitar «n» (1); Editor de glifo › Empezar a dibujar «n» › Dibujar el contorno (1) |

### Better in after-es

None.

## Labels that attract the wrong task

Where first choices went when they missed. A line that collects several tasks is a finding about its name.

### before-es

| line | times | tasks |
| --- | --- | --- |
| ADN › Master a editar: Light Regular Bold Todos | 2 | t01 |
| Agentes › Ver resueltas (3) / Ocultar resueltas (3) | 2 | t07 |
| Glifo › avance 574 · 67 \| 67 | 2 | t19 |

### after-es

| line | times | tasks |
| --- | --- | --- |
| Parámetros › Máster que editas: Light, Regular, Bold, Todos | 2 | t01 |

### after-en

| line | times | tasks |
| --- | --- | --- |
| Parameters › Master to edit: Light, Regular, Bold, All | 2 | t01 |

## Every task

### t01

In the heaviest version the H is too broad, but in the others it is fine: slim it down there. / En la versión más negra la H es demasiado ancha, pero en las demás está bien: adelgázala ahí.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 0 % | 0 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | ADN › Master a editar: Light Regular Bold Todos (2); ADN › Proporciones › Ancho (1) |
| after-es | 3 | 0 % | 0 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | Parámetros › Máster que editas: Light, Regular, Bold, Todos (2); Parámetros › Ajustar solo en «n» (1) |
| after-en | 3 | 0 % | 0 % | 0 % | 33 % | 0 % | 100 % | 0 % | 0 % | Parameters › Master to edit: Light, Regular, Bold, All (2); Glyph editor › Light Regular Bold (1) |

### t02

The O looks smaller than the H beside it: let the round ones poke out a little more above and below. / La O parece más pequeña que la H de al lado: deja que las redondas asomen un poco más por arriba y por abajo.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |

### t03 ‡

There is a hole between the A and the V: bring those two closer together. / Hay un hueco entre la A y la V: acerca esas dos.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 0 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 67 % | 67 % | 0 % | 33 % | 100 % | 0 % | 0 % | 33 % | Espaciado y kerning › (panel lateral, sin nombre) › Pares de kerning (1) |
| after-en | 3 | 67 % | 33 % | 0 % | 33 % | 67 % | 33 % | 0 % | 0 % | Spacing & kerning › (side panel, no name) › Kerning pairs (1) |

### t04

Give every letter little feet. / Ponles piececitos a todas las letras.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t05

See how a long passage reads when it is printed tiny. / Mira cómo se lee un pasaje largo impreso en diminuto.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 67 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 67 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t06

Get something you can install on your computer and use in other programs. / Consigue algo que puedas instalar en tu ordenador y usar en otros programas.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |

### t07 (control)

You said yes to what the assistant did to the g, and now you regret it: go back. / Dijiste que sí a lo que hizo el asistente con la g y ahora te arrepientes: da marcha atrás.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 33 % | 33 % | 67 % | 0 % | 0 % | 100 % | 0 % | 0 % | Agentes › Ver resueltas (3) / Ocultar resueltas (3) (2) |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | – |

### t08

This project went nowhere: get rid of it. / Este proyecto no va a ninguna parte: deshazte de él.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 33 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 67 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |

### t09

Last week you threw out one of your designs by mistake: bring it back. / La semana pasada tiraste por error uno de tus diseños: tráelo de vuelta.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 0 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t10

Make a logo out of a single word. / Haz un logotipo a partir de una sola palabra.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 0 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 0 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t11

Make the whole alphabet lean a few degrees to the right. / Haz que el alfabeto entero se tumbe unos grados hacia la derecha.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t12

Make the fine strokes finer and leave the heavy ones alone. / Afina los trazos finos sin tocar los gruesos.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 67 % | 67 % | 0 % | 33 % | 67 % | 33 % | 0 % | 0 % | Parámetros › Grosor y contraste › Grosor del asta (1) |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t13

Decide what it will be called and sign it as yours. / Decide cómo se va a llamar y fírmala como tuya.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t14 (control)

You have an idea for posters: begin another design, apart from the one that is open. / Tienes una idea para carteles: empieza otro diseño, aparte del que tienes abierto.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |

### t15

You have drawn a handful of letters: have the lab make the rest. / Has hecho a mano unas pocas letras: que el laboratorio haga las demás.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |

### t16

You are about to try something risky: freeze today's state, so that later you can put both side by side. / Vas a probar algo arriesgado: congela el estado de hoy, para poder poner después los dos lado a lado.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 33 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 67 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t17

Everything looks cramped: let more air in around all the letters at once. / Todo se ve apretado: deja entrar más aire alrededor de todas las letras a la vez.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 67 % | 67 % | 33 % | 0 % | 67 % | 33 % | 0 % | 0 % | Glifos › Márgenes (1) |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t18

Let the lab take care of awkward couples such as Ty or Wa, so that you need not touch them one by one. / Que el laboratorio se ocupe de las parejas difíciles, como Ty o Wa, sin que las toques una a una.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 67 % | 67 % | 33 % | 0 % | 33 % | 67 % | 0 % | 0 % | Ritmo › Espaciado y kerning. Tab cambia de objetivo, flechas ajustan. (1) |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t19

The l bumps into whatever comes before it: give it more air there. The rest of the alphabet is fine. / La l choca con lo que tiene antes: dale más aire ahí. El resto del alfabeto está bien.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 33 % | 0 % | 33 % | 67 % | 0 % | 100 % | 0 % | 0 % | Glifo › avance 574 · 67 \| 67 (2) |
| after-es | 3 | 67 % | 67 % | 33 % | 0 % | 33 % | 67 % | 0 % | 0 % | Lista de glifos › Buscar glifo (1) |
| after-en | 3 | 100 % | 67 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t20

The m is too broad next to the others: slim it down in every version, and leave the other letters alone. / La m es demasiado ancha al lado de las otras: estréchala en cada versión, sin tocar las demás letras.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 33 % | 0 % | 33 % | 0 % | 0 % | 100 % | 0 % | 0 % | Glifos › Buscar glifo / (1); Glifo › Light Regular Bold (1) |
| after-es | 3 | 33 % | 33 % | 33 % | 33 % | 0 % | 100 % | 0 % | 0 % | Editor de glifo › ancho de avance 574 · 67 / 67 (1); Parámetros › Glifo n › Ancho de avance (1) |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 0 % | 67 % | 33 % | 0 % | – |

### t21

Find out whether anything is still wrong before you hand it to a client. / Averigua si queda algo mal antes de entregársela a un cliente.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t22

You like it but want surprises: let the lab suggest several relatives of what you have, and stay with one. / Te gusta, pero quieres sorpresas: que el laboratorio te enseñe unas cuantas parientes de lo que tienes, y quédate con una.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 0 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 0 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 0 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |

### t23 ‡

From now on, whatever you touch should affect the thinnest version and leave the others as they are. / A partir de ahora, lo que toques debe afectar a la versión más fina y dejar las otras como están.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |

### t24 ‡

Look at it halfway between the thinnest and the heaviest, without altering anything. / Mírala a medio camino entre la más fina y la más negra, sin alterar nada.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 33 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 67 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 67 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | – |

### t25

The assistant left a suggestion waiting: say yes to it. / El asistente te dejó una sugerencia esperando: dile que sí.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |

### t26

You do not like the g the lab came up with: throw it out and make it yourself, placing every node. / No te gusta la g que hizo el laboratorio: descártala y hazla tú, punto a punto.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 33 % | 33 % | 67 % | 33 % | 0 % | 100 % | 0 % | 0 % | Agentes › Propuesta: (título) › Rechazar (1); Glifo › Cuánto decides tú de esta letra › Trazo (1) |
| after-es | 3 | 33 % | 33 % | 33 % | 33 % | 0 % | 100 % | 0 % | 0 % | Glifos › Quitar «n» (1); Editor de glifo › Empezar a dibujar «n» › Dibujar el contorno (1) |
| after-en | 3 | 67 % | 67 % | 0 % | 33 % | 0 % | 67 % | 33 % | 0 % | Glyph editor › Start drawing “n” (1) |

### t27

Cover all the letters with a decorative effect that leaves what is underneath intact. / Cubre todas las letras con un efecto decorativo que deje intacto lo que hay debajo.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 33 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 33 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 67 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t28

Throughout the alphabet, the letters should look as if they were melting: longer trickles. / En todo el alfabeto, las letras deben parecer derretidas: que chorreen más.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t29

Make the logo look like polished metal. / Haz que el logotipo parezca de metal pulido.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t30

One letter of the logo came out ugly: let luck give you a different one and leave the rest. / Una letra del logotipo salió fea: que la suerte te dé una distinta y deje igual las demás.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t31 (control)

The currency sign you need is missing: put it in. / Falta el signo de moneda que necesitas: inclúyelo.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 33 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 67 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |

### t32

Find out how to do things without the mouse. / Averigua cómo hacer las cosas sin el ratón.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |

### t33

Send a colleague an address that opens exactly what you have on screen, sentence included. / Mándale a un colega una dirección que abra justo lo que tienes en pantalla, con su frase.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |

### t34

The lab will not stop complaining that it reads badly: tell it this one is only for posters. / El laboratorio no para de quejarse de que se lee mal: dile que esta es solo para carteles.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 67 % | 67 % | 33 % | 0 % | 33 % | 67 % | 0 % | 0 % | (barra superior, sin nombre) › Comandos, glifos, modos… › Paleta de comandos › Pedir a un agente: «(texto)» (1) |
| after-es | 3 | 67 % | 67 % | 33 % | 0 % | 0 % | 100 % | 0 % | 0 % | Agentes › Objetivo, por ejemplo «más legible a 12 px sin perder carácter» (1) |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 33 % | 67 % | 0 % | 0 % | – |

### t35

See your sentence with exactly what other people will get, not with the quick drawing of the lab. / Mira tu frase con lo mismo que recibirán los demás, no con el dibujo rápido del laboratorio.

| tree | n | first hits | most direct | second hits | right mode, wrong control | sure | unsure | lost | sure and wrong | where the misses went |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-es | 3 | 100 % | 100 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | – |
| after-en | 3 | 100 % | 100 % | 0 % | 0 % | 67 % | 33 % | 0 % | 0 % | – |
