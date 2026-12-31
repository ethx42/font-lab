# PR #90 mend: head 3a044b31 against main 6c950306

## Result

The mend works: after a visit to another typeface «Deshacer» is there again and gives back the first pin. The merge of `main` showed nothing broken. No new defect found.

## The pin

Which pin is in force was read from the browser's storage (`fontlab-copias`, key `ref/demo`: its time and the left margin of `n`, 2 at the first pin and 7 at the second). In the first scene the pins were also in different minutes, and Release said «Desde lo fijado» with the first one's time. Times are from just before the second pin.

| # | Done | Seen on 3a044b31 | Seen on main | Verdict |
|---|---|---|---|---|
| 0 | Pin, change, pin; to Cubierta and back | Message at 0.4 s; in Cubierta (1.9 s) without the button; back at 2.9 s with «Deshacer»; pressed: first pin (13:25:25.328, lsb 2) | Button shown in Cubierta and at home; pressed: first pin | pass |
| 1 | Same, with a real error in Cubierta (copy with clipboard permission denied) covering it, then closed | Error at 2.7 s; after closing, row empty; back at 4.3 s nothing offered; second pin stays | After closing, the message returns with «Deshacer»; it gives back the first pin | as designed, **differs from main**: the covered offer is gone for good |
| 2 | Press «Deshacer», then Ctrl+Z | Row empty; first pin stays after Ctrl+Z | Same | pass |
| 3a | Let the message go by itself at home (gone at 9.3 s), visit, come back | Nothing returns | Same | pass |
| 3b | Leave at once, stay 25 s, come back at 28 s | Text gone at 9.3 s (without its button while away); nothing returns | Same, gone at 9.3 s | pass |
| 4 | Pin, «Soltar» in Release, then its «Deshacer» | One message; «Deshacer» pins again with the same stored reference; row then empty | One message; «Deshacer» pins again, then the earlier «Fijado» message with its button comes back | pass; **differs from main** by not bringing the earlier message back |

## Sweep

| Done | Seen on 3a044b31 | Seen on main | Verdict |
|---|---|---|---|
| Typeface to the bin, «Deshacer» | Back, «está de vuelta» | not run | pass |
| Agent save by the API, its «Deshacer» | Message with button; pressing restores the earlier description | not run | pass |
| Lab stopped, one edit, 45 s | «Error al guardar», bar «No se guarda… Hay una copia en este navegador»; no row message. Trying Cubierta: «No se pudo abrir el proyecto: el servidor falló (502).», which stays after the lab is back; the edit is then in the lab | Same | pass |
| Saves refused (PUT answered 500), leave for Cubierta | «Lo último de «Lab Sans» no se pudo guardar en el laboratorio…» | Same | pass |
| Release with `n` drawn empty | «Release bloqueado: esta letra tiene el dibujo vacío: n. Dibújalas o quita su dibujo.» | Same | unchanged |

Seen on both: that release sentence mixes singular and plural («esta letra… Dibújalas»).

## How, and what was not produced

- Built pages, one lab and one page per side on their own ports, fresh sample projects per scene, Chromium 1280x720, real keys and mouse. Pins through «Fijar ahora» in the command palette.
- The empty drawing and the agent save were API writes. The refused save was answered by the browser harness.
- Not run: the pin case on the earlier head, to see it fail there.

Shots: `messages3/shots-3a044b3/`.
