# L0. A stop never costs a document

Findings F1, F7, F9 and F16 of the system review, in small pull requests that go one after another.

## The owner's list, final

Six questions and twenty-one texts. The same list alone, explained in Spanish, is `owner-L0-texts.md`. All that the first version asked is approved already and is not here.

**Questions.**

1. **A damaged pair stops creating or joining an italic.** The lab first puts the pair right by itself, **only when the damaged file still carries the mark that it shares with its other half**, and keeps that file aside. The same family name is no proof. Otherwise it stops, names the possible halves, and the designer joins them. It stops only creating or joining an italic. *Recommended: yes.* The button «Dejarla sin pareja» is left out.
2. **The lab refuses to start when the folder that `FONTLAB_PROJECTS_DIR` names does not exist.** Today it makes one with a sample typeface, and when the disk was only unplugged that leaves two folders to merge by hand. A fresh checkout, with no variable, starts as today; whoever wants a new folder elsewhere creates it first. *Recommended: yes.*
3. **Stopping may take up to 8 s, and a new lab may wait up to 9 s for one that is stopping.** It was 5 and 6. Only when another program holds the files during a save; a normal stop takes some 65 ms. *Recommended: yes.*
4. **Never replacing another version without asking**: saving, accepting a proposal and going back to a revision. It needs nothing new in saved projects: the lab works out a mark from the content, and the browser sends back the one its work was made on. If it does not match, the designer is asked; with nothing unsaved, what was on screen goes to a snapshot unless the lab moved forward from it. *Recommended: yes, and before the rest*: it can happen today.
5. **The offline notice stays still**, with its reason, until the lab can be worked with; today it comes and goes about every 9 s when the folder cannot be read. Then it goes by itself and what was pending is saved. *Recommended: yes.*
6. **A save that takes more than 5 s says so and goes on**, up to 60 s while the lab is alive; today it is cut at 15 s and called failed though the lab may have finished it. If the lab goes silent, the usual notice comes within some 15 s. *Recommended: yes.*

**Texts.** `{file}` is a path inside the projects folder. «Reintentar» / “Try again” is `app.retry.action`, which exists.

*Another version in the lab (question 4).*

| Id | PR | When and where | Spanish | English |
| --- | --- | --- | --- | --- |
| `app.conflict.message` | L0f | One more case (`another`) of the message that exists: what the lab has is not newer than yours and is different. The strip with «Conservar lo mío» and «Usar lo suyo» | El laboratorio tiene ahora otra versión de esta tipografía (revisión {revision}), que no viene de la que tenías aquí{count, plural, =0 {.} one {: # diferencia.} other {: # diferencias.}} | The lab now has another version of this typeface (revision {revision}), which doesn’t come from the one you had here{count, plural, =0 {.} one {: # difference.} other {: # differences.}} |
| `projects.replaced.toast` | L0f | Nothing was unsaved, and the lab comes back with another version: toast, once | El laboratorio tiene ahora otra versión de «{family}». La que tenías aquí está entre las instantáneas de este navegador, que solo guarda las 20 últimas. | The lab now has another version of “{family}”. The one you had here is among this browser’s snapshots, which keep only the last 20. |
| `tester.snapshot.beforeReplaced.name` | L0f | Name of that snapshot, in the Tester | Lo que tenías aquí, {when, dateTime} | What you had here, {when, dateTime} |
| `server.error.document.changed` | L0f | HTTP only: the dashboard never shows it, it asks what to do. A save, an accept or a restore made on another document | Esto se hizo sobre otra versión del documento. Vuelve a leerlo antes de guardar. No se cambió nada. | This was made on another version of the document. Read it again before you save. Nothing was changed. |

*The folder, proposals, italics and the Trash. On screen, in the notice or dialog of whoever asked.*

| Id | PR | When and where | Spanish | English |
| --- | --- | --- | --- | --- |
| `server.error.proposal.savesUnreadable` | L0a4 | Accepting a proposal, of a typeface or a piece, when a later revision, or the folder of the history, cannot be read: toast. Two endings | **Una revisión:** No se sabe si «{title}» ya se aplicó, porque no se puede leer «{file}». Ahora no se aplicó nada. Vuelve a intentarlo. Si sigue igual, mira si el cambio ya está hecho; si no lo está, rechaza la propuesta y pide otra.<br>**La carpeta:** No se sabe si «{title}» ya se aplicó, porque no se puede leer la carpeta «{file}». Ahora no se aplicó nada. Comprueba que el laboratorio pueda leer esa carpeta y vuelve a intentarlo. | **A revision:** The lab can’t tell whether “{title}” was already applied, because “{file}” can’t be read. Nothing was applied now. Try again. If it stays the same, look whether the change is already there; if it isn’t, reject the proposal and ask for another.<br>**The folder:** The lab can’t tell whether “{title}” was already applied, because the folder “{file}” can’t be read. Nothing was applied now. Check that the lab can read that folder, then try again. |
| `server.error.projects.gone` | L0a4 | The projects folder was there and is not, or is empty: anything that reads or writes, on screen and for agents | La carpeta de proyectos no está en su sitio, o está vacía. Puede que su disco se haya desconectado o que alguien la haya movido. El laboratorio no ha borrado nada. Devuélvela a su sitio y podrás seguir. Si la moviste a propósito, para el laboratorio y arráncalo con la ruta nueva en FONTLAB_PROJECTS_DIR. Si la vaciaste a propósito, basta con pararlo y arrancarlo. | The projects folder isn’t in its place, or is empty. Its disk may have been disconnected, or somebody may have moved it. The lab has deleted nothing. Put it back and you can go on. If you moved it on purpose, stop the lab and start it with the new path in FONTLAB_PROJECTS_DIR. If you emptied it on purpose, just stop it and start it again. |
| `projects.missing.message` | L0a4 | The typeface you have, or had, open is not in the lab, nor in the Trash: the notice above the work, with the button «Descargar copia» that exists | «{family}» ya no está en el laboratorio, y tampoco en la papelera. La tipografía sigue entera en esta ventana: descarga una copia antes de cerrarla. | “{family}” is no longer in the lab, nor in the Trash. The typeface is still whole in this window: download a copy before you close it. |
| `server.error.pair.unreadable` | L0a5 | Creating an italic, when the lab could not repair the pair by itself: in its dialog. Three endings | No se sabe si «{family}» ya tiene pareja, porque no se puede leer «{file}». No se creó ni se cambió nada, y lo demás sigue funcionando.<br>**El archivo no se deja leer:** Comprueba que el laboratorio pueda leer ese archivo y vuelve a intentarlo.<br>**Está dañado y hay candidatas:** Su pareja puede ser {candidates, list, quoted}. Abre la que sea y elige «Unir con su redonda…»; si está en la papelera, restáurala antes.<br>**Su cursiva está unida a otra:** Su cursiva es «{candidate}», pero ahora está unida a «{other}», que puede ser una copia de esta tipografía. Si lo es, muévela a la papelera y vuelve a intentarlo. | The lab can’t tell whether “{family}” already has a pair, because “{file}” can’t be read. Nothing was created or changed, and everything else still works.<br>**The file can’t be read:** Check that the lab can read that file, then try again.<br>**It is damaged and there are candidates:** Its pair may be {candidates, list, quoted}. Open the right one and choose “Pair with its upright…”; if it is in the Trash, restore it first.<br>**Its italic is paired with another:** Its italic is “{candidate}”, but it is now paired with “{other}”, which may be a copy of this typeface. If it is, move it to the Trash and try again. |
| `server.error.trash.entryUnreadable` | L0a5 | Restoring a typeface: in the Trash | No se pudo restaurar «{family}», porque no se puede leer «{file}». Sigue en la papelera. Comprueba que el laboratorio pueda leer ese archivo y vuelve a intentarlo. | “{family}” couldn’t be restored, because “{file}” can’t be read. It is still in the Trash. Check that the lab can read that file, then try again. |

*In the terminal: English on screen, as the other lines of the server; the Spanish goes in the audit. `{port}` is written without grouping. `{path}`, `{value}` and `{reason}` go through `logSafe`.*

| Id | PR | When and where | Spanish | English |
| --- | --- | --- | --- | --- |
| `server.log.projects.absent` | L0a4 | `FONTLAB_PROJECTS_DIR` names a folder that does not exist. Goes with question 2 | [font-lab] la carpeta de proyectos «{path}» no existe, y es la que dice FONTLAB_PROJECTS_DIR. Conecta su disco o corrige la ruta. Si es una carpeta nueva, créala antes de arrancar. | [font-lab] the projects folder “{path}” does not exist, and FONTLAB_PROJECTS_DIR names it. Connect its disk or correct the path. If it is a new folder, create it before you start. |
| `server.log.port.lab` | L0d | Another lab answers on the port. At once | [font-lab] ya hay un laboratorio{access, select, readOnly { (solo lectura)} other {}} en {url}, {folder, select, same {con esta misma carpeta de proyectos} another {con otra carpeta de proyectos} other {y no dice con qué carpeta de proyectos}}. {both, select, yes {Páralo y vuelve a arrancar, o ten los dos: arranca este con PORT=<número>. Tus agentes siguen con el laboratorio que diga su FONTLAB_URL: para traerlos aquí, mira «Solución de problemas» en README.es.md.} other {Páralo y vuelve a arrancar. Dos laboratorios con una misma carpeta de proyectos pueden perder lo que guardas.}} | [font-lab] a lab{access, select, readOnly { (read-only)} other {}} is already running at {url}, {folder, select, same {on this same projects folder} another {on another projects folder} other {and it does not say on which projects folder}}. {both, select, yes {Stop it and start again, or have both: start this one with PORT=<number>. Your agents go on with the lab that their FONTLAB_URL names: to bring them here, see “Troubleshooting” in README.md.} other {Stop it and start again. Two labs on one projects folder can lose what you save.}} |
| `server.log.port.waiting` | L0d | Nothing answers on the port, after 0.5 s | [font-lab] el puerto {port} está ocupado y no responde. Se espera {seconds, plural, one {# segundo} other {# segundos}}, por si aún lo tiene un laboratorio que acaba de parar… | [font-lab] port {port} is in use and does not answer. Waiting {seconds, plural, one {# second} other {# seconds}}, in case a lab that has just stopped still holds it… |
| `server.log.port.taken` | L0d | Something that is not a lab answers (at once), or nothing after 6 s | [font-lab] otro programa está usando el puerto {port}. Ciérralo, o arranca el laboratorio con PORT=<número> y cambia FONTLAB_URL para tus agentes: mira «Solución de problemas» en README.es.md. | [font-lab] port {port} is in use by another program. Close it, or start the lab with PORT=<number> and change FONTLAB_URL for your agents: see “Troubleshooting” in README.md. |
| `server.log.port.address` | L0d | The port is not taken: this address cannot be listened on | [font-lab] no se puede escuchar en {host}:{port}{code, select, none {} other { ({code})}}. Revisa HOST y PORT. | [font-lab] cannot listen on {host}:{port}{code, select, none {} other { ({code})}}. Check HOST and PORT. |
| `server.log.port.invalid` | L0d | `PORT` is not a port. Before anything starts | [font-lab] PORT es «{value}», que no es un puerto: escribe un número entero del 1 al 65535. | [font-lab] PORT is “{value}”, which is not a port: write a whole number from 1 to 65535. |
| `server.log.startFailed` | L0d | Anything else fails at the start | [font-lab] el laboratorio no pudo arrancar: {reason} | [font-lab] the lab could not start: {reason} |

*Notices of the dashboard.*

| Id | PR | When and where | Spanish | English |
| --- | --- | --- | --- | --- |
| `proposals.alreadyApplied.toast` | L0e1 | Accepting a proposal that had been applied: toast | «{title}» ya se había aplicado, en la revisión {revision}. No se volvió a aplicar y no cambió nada. | “{title}” had already been applied, in revision {revision}. It was not applied again, and nothing was changed. |
| `server.error.requestTooLarge` | L0e1 | HTTP only: the dashboard never sends one so large | La petición es demasiado grande: el límite es de 1 KB. | The request is too large: the limit is 1 KB. |
| `app.save.slow.status` | L0e1b | A save has gone 5 s without an answer and the lab is alive: beside the name, in place of «Guardando…» | Guardando… Tarda más de lo normal; tus cambios siguen aquí. | Saving… It is taking longer than usual; your changes are still here. |
| `projects.list.outdated.status` | L0e1b | The list could not be read again: menu of typefaces, with «Reintentar» | La lista de tipografías puede no estar al día: no se pudo volver a leer. | The list of typefaces may be out of date: it couldn’t be read again. |
| `lettering.typefaceUnknown.status` | L0e1b | The same, on a piece whose typeface is not in the list; with «Reintentar» | Esta pieza usa la tipografía «{id}», que no está en la última lista que se pudo leer. Puede que esa lista no esté al día. | This piece uses the typeface “{id}”, which isn’t in the last list that could be read. That list may be out of date. |

**Where these are not the attack's words**, and why:

| Text | Difference |
| --- | --- |
| `server.error.projects.gone` | One sentence more: whoever emptied the folder on purpose had no way out in it |
| `server.error.pair.unreadable` | Its endings, three: a file that cannot be read, candidates to choose from, and an italic that is joined to what may be a copy. **It names the button as it is today, «Unir con su redonda…».** The new name, «Emparejar con su redonda…», is decided (`projects.pair.join.label`, `names.md`), and no pull request under way carries it: it comes with PR 14 of the language plan (`components/Italic.tsx`, `lib/pair.ts`). The sentence takes the label from the same constant as the button, so that both change at once |
| `app.conflict.message` | As the attack corrected it: no count when it is 0. The three cases that exist (`newer`, `agent`, `other`) get the same tail |
| `server.log.port.lab`, `server.log.port.taken` | `LAB_API` is gone: with S8 closed in the code, `PORT` alone moves both halves |
| `server.error.requestTooLarge` | None in the words. The size comes from the real limit, through the format of the language |

New since the second attack: the four of L0f and `server.log.projects.absent`. The other twelve are the attack's as given. **#40's sentence for a folder that is there and cannot be read stays**; its advice, to look at permissions, would be wrong for one that is gone.

## What changed in this revision

*Fourth revision, after “Third attack” (`break-L0.md`); the one before is `l0/design-L0.before-11.md`. It is the last on paper: from here each part is built, and its head reviewed. No code of these parts exists; nothing was run for this revision.*

| Part | What changed |
| --- | --- |
| L0f | T1: the comparison is in the one function that replaces a document, with every route in a table. T2: one sentence for when a snapshot is taken. T7, T8, T13 |
| **L0g** (new, small) | T2's second half: a save never writes over a revision with other content |
| L0a4 | T5: the scripts make their folder, on top of `lw-worker-ends`. T10: a value for each run tells the same folder with another number. T11: the folder is asked before the history and before `release.json` |
| L0a5 | T3, T4: the shared token is the only proof, and it is looked for in every pair |
| L0d | T12: an empty `PORT` is no `PORT`, in both halves and for the agents |
| L0e1b | T6: one line of events for all the tabs, always. T9: the line has a limit of its own, which never says “lost” |

## Order

| | PR | What it gives | Kind | Needs | State of this text |
| --- | --- | --- | --- | --- | --- |
| 1 | **L0a** | Every document is written whole and read whole | Internal | — | **in `main`** (#41) |
| 2 | **L0a2** | A proposal is applied once, whatever stops the lab | Internal | L0a | **in `main`** (#42) |
| 3 | **#40** | An id that the Trash holds is not given out; a folder that cannot be read is said | Texts approved | — | built |
| 4 | **`lw-worker-ends`** | The Python worker ends with its lab, and the scripts ask it through `createWorker` | Internal | — | built, in review |
| 5 | **L0f** | No document is replaced by work made on another one without asking | The designer sees it when it happens: four texts, question 4 | L0a2, #40 | **build first** |
| 6 | **L0g** | A save never writes over a revision with other content | Internal | L0f | ready to build |
| 7 | **L0a4** | Accepting, creating and forgetting never rest on a read that failed or a folder that is gone | Four texts, question 2 | L0f, `lw-worker-ends` | ready to build |
| 8 | **L0a5** | The same for the italic and the Trash; a damaged pair is put right | Two texts, question 1 | L0a4 | ready to build |
| 9 | **L0b** | A stop waits for the saves under way | Internal, decided; question 3 | L0a2 | patch, to put on the new head |
| 10 | **L0c** | Traces: unreadable documents, refused saves, dead workers | Internal | L0b, L0a5 | patch, to put on the new head |
| 11 | **L0d** | One lab per projects folder; a start that fails lets go; one `PORT` for the two halves | Approved, but for six lines | L0b, L0c | claim: patch; start and port: ready to build |
| 12 | **L0e1** | Say it: notes on screen and to agents | Approved, but for two sentences | L0d, #40 | patch, to put on the new head |
| 13 | **L0e1b** | The dashboard asks again when it should, and does not cut a save | Three texts, questions 5 and 6 | L0e1 | ready to build |
| 14 | **L0e2** | Repair what a lab left cut | The behaviour is approved | L0e1, L3b | one paragraph |

- **Why L0f first.** It is the only one of these that loses sight of work with no failure at all, and everything after it leans on it: a folder that comes back changed (L0a4) and a save with no known answer (L0e1b) are both settled by its mark. It touches `resume`, which #40 changes, so it goes after #40.
- **Is L0a4 still before L0b and L0c?** Yes, and L0a5 too. They close ways of losing work; L0b and L0c do not. And their tests (`absent.test.ts`, `absent-trash.test.ts`) are what shows a wrong resolution when L0c is put on top (B1). L0b does not need them: if they are late, L0b may go first, at the cost of a second small conflict in `store.ts`.
- **Does L0c shrink?** A little. The reader of names, the 503s, `put` answering with what it read before the move, and every decision about a failed read are no longer its own: it changes the reader inside each line and adds the note. Its notes, its console lines and its health stay as they are.
- **L0a3** (documents read from memory) is only about speed. It goes after L0a5, at any time.
- **`lw-worker-ends` before L0a4**, because both change `worker.py` and the scripts that ask it.
- **#40** goes before L0f and L0a4: it already closes the worst case, with its sentences approved.
- **Way back:** the reverse order; each can be reverted alone in that order.

**Before building 9 to 12.** Their patches stand on `bbf5e4f`. They were tried, without running anything, on `l0a2-accept-once` at `4ab9a81`, one after another with a three-way apply. These files conflict; the rest go in, tests included. #40, L0f, L0g, L0a4 and L0a5 are not in that trial, and will add conflicts in `store.ts`, `trash.ts` and `index.ts`.

| PR | Conflicts |
| --- | --- |
| L0b | `lab.ts`, `store.ts` |
| L0c | `trash.ts`, `lettering/store.ts`, `lettering/encargos.ts` |
| L0d | none |
| L0e1 | `app.ts`, `disk.ts`, `history.ts`, `apps/web/src/lib/persistence.ts` |

The first task of each is that rebase, by whoever builds it: tests first, seen to fail on the new head, then the change. The counts in each section are of the old base and have to be taken again. Three-way without conflict does not mean right: `tsc` and the touched files after each.

**Patches.** For each of L0a, L0a2, L0b, L0c, L0d and L0e1: `<PR>-r2-tests.patch`, `<PR>-r2-change.patch`, `<PR>-r2-audit.patch`, in that order. L0a and L0a2 started at `main`, `ec07bf2`; for those two the branches are what counts. The others start at `l0a2-accept-once`, `bbf5e4f`. The generated audit files are not in them: run the generators after each three. The `*-final.patch` of L0 belong to the first version, on 8f507c2. Mutations: `l0a-r2-mutations.txt`, `l0bcde-r2-mutations.txt`.

**Bun.** Everything ran on Bun 1.3.10, the version of CI, first in `PATH`, on Linux (ext4, 4 shared cores).

## What was found, and measured

*Of the first version, on 8f507c2. The numbers measured again are in each section.*

Beyond what the review said:

1. **Atomic writes alone are not enough.** With only the writes changed, the list still lost the project in 1.8 to 2.2 % of its reads (47 of 2164, 44 of 2157, 39 of 2147), with «Failed to parse JSON». The cause is in the reading: `Bun.file(f).exists()` followed by `.json()` **on the same object** keeps the size of the first call and reads that much of the newer file. Alone, against a writer that renames: 1320 bad of 10697 reads; `Bun.file(f).json()` alone, `.text()` and `readFile`: 0 of 14181, 11837 and 9788. Bun 1.4.5 does the same (1827 of 17120). So L0a changes the reading too.
2. **One file can take everything down.** A `project.json` holding `{}` makes `GET /api/projects` answer 500, and the server does not start (`list()` reads `p.meta.family`).
3. **A lab whose only project cannot be read starts another**, `demo-2` «Lab Sans», and says nothing.
4. **A restore from the trash on a disk that fills up** cuts the `project.json` in the trash, every time; the entry then vanishes from the list.
5. **`bun --watch` replaces the program in place** (same pid), without a signal and without running any exit handler. No shutdown code can protect a save from a change in the source: only the way of writing does. A closed terminal sends SIGHUP, which `main` does not listen to.

| Measure | `main` | With L0 |
| --- | --- | --- |
| `kill -9` at a random moment, 300 saves of 4.5 kB: document cut / snapshot cut / history ahead of the document | 0 / 1 / 66 | 0 / 0 / 0 |
| The same, 300 saves of 475 kB | 1 / 0 / 2 (that project then answers 500, its history too) | 0 / 0 / 0 |
| Reads during 300 saves of 475 kB, three runs: missing from the list | 512 of 1015, 90 of 595, 245 of 751 | 0 of 2158, 0 of 2161, 0 of 2136 |
| … `GET` that fails | 972 of 2422, 93 of 1447, 317 of 1761 | 0 of 5673, 0 of 5736, 0 of 5636 |
| … history that fails | 976 of 1730, 115 of 849, 439 of 1195 | 0 of 2238, 0 of 2263, 0 of 2231 |
| One save through the store, 4.5 kB, median [min–p95] of 120, three runs | 0.68 [0.37–4.61], 0.65 [0.39–2.62], 0.63 [0.40–3.16] ms | 3.10 [1.18–11.87], 2.96 [1.53–8.43], 2.55 [1.15–7.53] ms |
| One save, 475 kB | 10.83 [6.14–20.94], 8.93 [5.69–17.71], 8.66 [6.08–15.76] ms | 15.32 [9.79–26.06], 13.52 [9.31–24.59], 13.08 [9.29–23.74] ms |
| Two labs on one folder, the same revision saved through both, 40 rounds, three runs: both told 200, one save gone | 24, 15, 20 | the second does not start |

The extra 2 to 5 ms of a save is the price of the flush to the disk, twice (snapshot and document). The browser saves at most once per pause in the work, so nobody sees it.

`historyBehind`, the only trace a kill can leave now (20 of 300 small saves), is a missing line in `index.jsonl`; the reader makes it good. A kill can also leave a `*.tmp` (112 of 300 small, 2 of 300 big): nothing takes it for a document, Git ignores it, and L0e1 sweeps it.

## The rules L0 sets

- A document is written by `writeJson` and read by `readJson` (`disk.ts`), and nowhere else. A test reads the sources and fails if a file does otherwise. Left out by name: `release.ts` and `lettering/tools.ts` (what they write can be made again) and `ir.cli.ts`. Nowhere at all is a file asked whether it exists and then read.
- `writeWhole`: temporary name in the same folder, flush of the file, rename, flush of the folder. The folder is flushed in every document write, since the new name lives there. Windows has no such call.
- **The save is done when the document is in its place.** Order: snapshot, document, line of the index.

| Stopped after | `main` leaves | L0 leaves |
| --- | --- | --- |
| writing part of the snapshot | a cut `N.json`; document N−1 | a `.tmp`; document N−1 |
| the snapshot | `N.json` without its document: harmless, the next save writes N again | the same |
| the index line (`main`) | a history that says N while the document is N−1; the next save repeats N | cannot happen: the line comes last |
| part of the document | **a document cut or empty: the project is gone from the list** | a `.tmp`; document N−1 |
| the document | everything | document N without its line: the reader takes it from `N.json` |
| part of the index line | a history that answers 500 for ever | the bad line, and one glued to it, are skipped and read from their snapshots |

The index is written again, whole and under the lock, when lines are missing or bad. Nothing above the document's revision is listed. No «roll forward» of a snapshot without its document: the browser was not told that it was saved and still has the work; moving the revision under it would give it a false conflict.

## Limits, stated

- **Not tried:** Windows, macOS, Firefox, WebKit, a power cut, an antivirus really holding a file (simulated by replacing the rename), a network folder.
- On macOS `fsync` may not reach the platter (that takes `F_FULLFSYNC`); against a stop of the program it does not matter.
- Two machines on one synced folder (Dropbox, iCloud) are **not** detected: the lock is the system's, of one machine.
- A document that is a symbolic link is replaced by a file.
- A save needs, for a moment, room for a second copy of the document.
- Accepting a proposal is still two writes, the project and the proposal (F7). L0a2 makes the second one safe to repeat.
- F6 and F10 are not here.

**Results.** Both `tsc` clean and `extract.ts --strict` with 0 rows without a decision and 0 orphans after each three patches; `scripts/identity.ts` gives the same output as `main` on the last tree. Test files run: see the end. The whole suite was **not** run.

---

# L0a. Every document is written whole and read whole

*Second version, on `main` at `ec07bf2`. The code is in the patches and is not repeated here.*

> **Decided after this text.** The 422 sentence for a damaged revision is L0e1's; L0a answers what `main` answers, pinned by a test. A read-only lab reads the whole history and writes nothing. The branch `l0a-whole-writes` is what counts, not the L0a patches.

**Goal.** Whatever stops the lab, and whenever, a document is the one before or the new one. Whoever reads during a save finds one of the two. The history lists what was saved, all of it, and nothing else.

**The defect (F1, B-findings 4, 14, 15, 19, 21).** `Bun.write` empties the file and then fills it (`store.ts`, `lettering/store.ts`, `encargos.ts`, `trash.ts`): a stop, a full disk or a reader in between finds a part. `exists()` and then a read on one `Bun.file` cuts a newer file at the older size; `/files` does it on today's `main` too. The history is read with `JSON.parse` of every line, so one bad line loses all of it, and its line is written before the document, so a save that failed is listed.

**What it does.**

| File | Change |
| --- | --- |
| `disk.ts` (new) | `writeWhole`, `writeJson`: another name in the same folder, wait for the disk, rename, wait for the folder. The mode of the file is kept, and a document its owner has locked is refused, as today. A file another program holds is waited for 2.5 s. `readJson`, `readBytes`: one read, nothing when there is none, an error when it cannot be read |
| `history.ts` (new) | `saveWithHistory`: snapshot, document, line, in that order. `readHistory(folder, upTo, alone)`: nothing above the document's revision; a line needs its four fields, or its save is used; a list with lines missing or bad is written again, whole, under the lock of whoever saves there. `readSave`: a save that is damaged answers with a sentence |
| `store.ts`, `lettering/store.ts`, `lettering/encargos.ts` | use them |
| `trash.ts` | `relabel`: sixteen files at a time, the disk waited for once a folder at the end, before the project leaves the trash |
| `app.ts`, `config.ts` | `/files` and `.env` read once, with no `exists()` before |
| `.gitignore`; `rules.ts`, `surfaces.ts` of the copy audit | `projects/**/*.tmp`; one skip rule for the mode of `open`, one surface |

**Not in scope.** Repairing a document that is already cut (L0e2). The notice on screen (L0e1): here an unreadable revision is one line in the console. The files of a release (L2b). Sweeping `.tmp` (L0e1). The proposal applied and not noted: **L0a2**.

**Depends on.** Nothing.

**Test that fails first.** `L0a-r2-tests.patch` alone on `ec07bf2` (`l0a-r2-failing.txt`): 8 of the 11 tests of `documents.test.ts` fail, each for its own reason, and so does the new one of `server.test.ts` (a file replaced by a longer one comes cut). The other two of `documents.test.ts` pass on `main` and guard: a `.tmp` is nobody's document, and a document keeps its mode. A third guard, a locked document, is skipped for root. `disk.test.ts` and `history.test.ts` cannot load there: they listen in at `disk`, the new module. With `L0a-r2-change.patch` all pass (`l0a-r2-passing.txt`).

No existing test changes what it expects. One is added to `server.test.ts`.

**What cannot be tested.** That the disk obeys. The tests record that the lab asks for the file and then for the folder, before the next step; they fail when either is dropped. A power cut was not tried.

**Mutations.** 32 changes to this patch, all caught: `l0a-r2-mutations.txt` says by which test. Six were missed at first and got a test.

**Audit.** `L0a-r2-audit.patch`: three rows. Two are console lines (`server.log.historyIndex`, `server.log.historyUnreadable`). One is read by a person, only on opening a damaged revision: «La revisión 3 de «x» no se puede leer: su archivo está dañado.» / “Revision 3 of “x” can’t be read: its file is damaged.” The generated files come from `bun scripts/copy-audit/extract.ts`.

**What a client can notice.**

| What | `main` | L0a |
| --- | --- | --- |
| *In normal use* | | |
| One save, 4.5 kB, median (p95), three runs | 0.89 (3.63), 0.85 (3.24), 0.77 (2.23) ms | 3.33 (11.62), 3.27 (7.71), 3.37 (10.27) ms |
| One save, 475 kB | 8.60 (16.86), 8.62 (15.86), 9.32 (14.87) ms | 12.18 (24.41), 13.22 (22.17), 12.76 (24.39) ms |
| A project read while it is saved | sometimes missing from the list, or 500 | there, whole |
| History of 8,000 saves | 5 ms | 13 to 15 ms (it also reads the names of the saves) |
| Back from the trash under another id, 300 saves | 19 to 73 ms, median 40 | 99 to 387 ms, median 117. The first version: 282 and 381 in the attack |
| Mode of a saved file | kept | kept (the first version lost it) |
| *When something fails* | | |
| `list_history` and `/history` after a refused save | list it | do not |
| The same with a bad line in the list | 500 | the whole history; the list is written again, so a `GET` may write in `history/`, also in a read-only lab |
| Opening or restoring a damaged revision | 500 “Internal server error” | 422 with the sentence above |
| A line of the list that cannot be written | the save answers 500 | the save is done and says so |
| A document another program holds (Windows) | 500 at once | waits up to 2.5 s, then 500 |
| A stop in the middle | may leave a cut document | may leave a `.tmp` beside it, which nothing reads |
| An accepted proposal still open after a stop | 8 in 60 stops | 16 in 60 stops, until L0a2 |
| *On disk* | | |
| A document that is a symbolic or hard link | written through | becomes a file of its own |
| Room needed for a save | the difference | a second copy, for a moment |

No tool, parameter, description or answer in normal use changes.

**Measured again on `ec07bf2`** (Bun 1.3.10, Linux, ext4, load 3 to 5).

| Measure | `main` | L0a |
| --- | --- | --- |
| `kill -9` during 200 runs of saves, 4.5 kB: document cut / snapshot cut / history ahead of the document | 0 / 12 / 24 | 0 / 0 / 0 |
| The same, 475 kB | 0 / 0 / 8 | 0 / 0 / 0 |
| The breaker's loop, a whole server stopped 60 times: history ahead of the document | 5 | 0 |
| … a document left cut | one piece, which then answers 500 in the 24 rounds that follow | none |
| … accepted in the project, open in the list | 8 (536 accepts) | 16 (403 accepts) |
| … of those, accepting again applies it a second time | 8 of 8 | 16 of 16 |
| Three runs of 300 saves of 475 kB: list without the project | 55 of 563, 93 of 615, 55 of 567 | 0 of 2369, 0 of 2474, 0 of 2455 |
| … `get` that fails | 19 of 1457, 148 of 1526, 51 of 1439 | 0 of 6344, 0 of 6329, 0 of 6270 |
| … history that fails | 52 of 786, 170 of 902, 74 of 816 | 0 of 2728, 0 of 2768, 0 of 2767 |
| History of 8,000 saves, its list missing: first look / next | 0 entries | 646 ms / 12 ms, 8,000 entries |
| … its list cut in half | `SyntaxError` | 337 ms / 12 ms, 8,000 entries |

In the first version those 646 and 337 ms were paid at every look. A save cut short leaves at most a missing line (19 of 200 small, 4 of 200 big), made good at the next look, and a `.tmp` (71 and 31 of 200).

The restore still costs three times what it did. It is no longer the wait for the disk: 300 renames over existing files take some 80 ms by themselves here.

**Risk.** Medium: every save goes through here. Look at the time of a save on the designer's machine, and at Windows (CI runs it; nobody has tried it by hand). After a power cut in the middle of a restore under another id, the project is still in the trash; on file systems that do not flush a replaced file with its folder (ext4 does by default), an old revision could come back empty.

**Way back.** Revert L0a2, then this. Nothing in the format changes. A `.tmp` left behind is harmless.

**Tasks by model.**

1. Sonnet: a branch from `main`; apply `L0a-r2-tests.patch`, run it, see it fail as in `l0a-r2-failing.txt`; commit. Apply `L0a-r2-change.patch` and `L0a-r2-audit.patch`, run the extractor, commit. Open the pull request with the two tables above and the number of proposals.
2. Haiku: `bunx tsc -p tsconfig.json`, `bunx tsc -p apps/web`, `extract.ts --strict`, `scripts/identity.ts` against `main`, the whole suite.
3. An Opus who did not write this: review. Suggested targets: `readHistory` with saves under way, `writeWhole` on Windows, and the mutations.

**Kind.** Internal, by the first part of the first table: in normal use only the time of a save changes. One new sentence exists, for a damaged revision. If the owner wants to approve every sentence first, leave that one for L0e1 and answer the existing 404 meanwhile.

## Windows

*Patches on `e86cead`, in order: `L0a-win-tests`, `L0a-win-change`, `L0a-bot-tests`, `L0a-bot-change`. Outputs: `l0a-win-*.txt`, `l0a-bot-*.txt`, `l0a-win-simulation.txt`, `l0a-win-mutations.txt`.*

**What happened.** Windows does not replace a file that is open, nor move a folder with an open file inside. The lab reads its own documents all the time, so a save could wait 2.5 s and be refused. `main` writes in place and does not meet it.

**What the code does**, the same on every system:

- **Turns, in `disk.ts`.** A read waits for the moves asked for before it. A move waits for the reads and moves asked for before it. A move is a document taking its place, or a folder going to the trash or coming back. A folder counts with all that is inside it; other paths wait for nobody.
- **No circle:** everybody waits only for whoever came first. The locks of the store are always outside; what runs in a turn is one call to the disk and takes no lock.
- **Nothing is kept** of a turn that ended. While another program holds a file, up to 40 ms of each wait are inside the turn and the rest outside, so the lab goes on reading.
- **A read ends with a turn of Bun's loop** (`setImmediate`). See the third round, below.
- **`readFile`, and not `Bun.file()`.** In Bun 1.3.10 on Windows, `Bun.file()` answers before its file is closed (`FileCloser.doClose` and `Closer.close`, in its source). Turns around it would not be enough: under the simulation the real test still fails.
- **Other programs.** A write waits 2.5 s, as before. A read waits 150 ms, and only for EBUSY: it no longer meets the lab's own writes. No permission is told at once.

**What Windows refuses, one by one.**

| What | Here |
| --- | --- |
| Replacing `project.json`, pieces, proposals, `pair.json`, commissions, a save, `index.jsonl` | In turns with its readers |
| Adding a line to `index.jsonl` while it is read | Allowed: files are opened shared. Another program that forbids it only costs the line, which is made good |
| Moving a project's folder: trash, restore | In turns with the reads inside it. Listing a folder's names is not a turn: the existing wait of 3.1 s covers it. `main` has the same exposure, and L0a did not add to it |
| `.env` | Only read |
| Release files | Written in place, or deleted with their folder, as on `main` |
| `fsync` | On a file opened to write, which is what it needs. Folders are skipped |
| `chmod` | Skipped |
| A read-only document | Refused before writing, by `access` |
| Removing a `.tmp` | After closing it. If another program holds it, it stays, and L0e1 sweeps it |
| `Demo` and `demo` | One turn: paths are compared in lower case |

**What CI on Windows will prove**, once it is green: that the lab does not get in its own way. **What it cannot prove:** an antivirus, an indexer or a synced folder that holds a file longer than the wait. The save is then refused and the document stays as it was.

**Measured** against `e86cead`, medians of three runs each, machine shared:

| | Before | After |
| --- | --- | --- |
| Read, small | 0.06 to 0.07 ms | 0.04 to 0.07 ms |
| Read, 475 kB | 0.68 to 0.72 ms | 0.88 to 0.97 ms |
| Save, small | 3.2 to 3.9 ms | 1.8 to 3.0 ms |
| Save, 475 kB | 13.0 to 13.4 ms | 14.6 to 14.9 ms |
| List of 47 | 1.1 to 1.2 ms | 1.6 to 1.9 ms |
| Restore under another id, 300 saves | 41 to 74 ms | 64 to 70 ms |
| The same, 3000 saves | 343 to 358 ms | 683 to 913 ms |

The restore costs more because every file is now on the disk before it takes its place.

## Windows, third round

*Patches on `241d25b`, in order: `L0a-win2-tests`, `L0a-win2-change`, `L0a-win2-audit`. Outputs: `l0a-win2-failing.txt`, `-passing.txt`, `-simulation.txt`, `-mutations.txt`. Nothing here was run on Windows.*

**Established** (Bun's source, and runs on Linux of `241d25b` as it is):

- **The readers starve Bun's loop.** `readFile` answers from a pool of threads into a queue, and Bun goes back to its loop only when the queue is empty. Eight readers of a 475 kB file kept a 1 ms timer waiting for 2 s. On Windows opening and closing a file handle is answered by that same loop, whatever the file, so every save of the process waits. `Bun.file()`, used on `e86cead`, answers there through the loop.
- **A file held for a moment after a read refuses every save.** With 5 ms, 22 of 22 saves are refused after 2.8 s each: a freed turn starts the rename just as a read ends, and each new try queues behind new reads.
- **`bad` can come from the test itself.** When the folder is removed under readers that go on, their reads fail. `afterAll` removes it, and in both logs the error comes after the last test.

**Not established:** how much each one weighs on Windows, and whether anything there really holds a file after a read. In CI no save was refused for good, so the second one cannot be the whole story in its extreme form. Starvation explains why a lab whose files nobody else was reading was slow too; it is the best explanation, not a proven one.

**What changed**, each with a test that fails first:

| Change | Test |
| --- | --- |
| A read ends with a turn of the loop | 8 readers with answers always ready: the loop runs before 50 reads, and not after 5000 |
| Up to 40 ms of each wait are inside the turn; tries and total wait are the same | Files held 25 ms after each read and each creation, 8 readers: 10 saves, a delete and a restore, none refused |
| Once the document is in its place, the save is done. A folder flush that fails after it is said in the console | 200, line, event, and the next save goes on; for typefaces and pieces |
| The flush of the snapshot's folder comes before the document and still refuses the save | 500, same revision, no event |
| A read-only store has nothing that writes: its methods refuse with 403 | 17 methods, typefaces, pieces and commissions |

`scripts/test.ts` now lets through the lines that start with `[measured]` when a file passes; without it the numbers of a green run are lost.

**Under the simulation** (40 saves, 475 kB, three readers that never pause; handles answer through the loop):

| | `241d25b` | Now |
| --- | --- | --- |
| Nothing held | 195 ms a save | 94 ms |
| Held 5 ms | 2.8 s, all refused | 174 ms, none refused |
| Held 30 ms | 2.8 s, all refused | 233 ms, none refused |

The "nothing held" row was measured before the quiet grew from 10 to 40 ms, which it does not use.

**The assumptions, one by one.**

| | Verdict | What the probe prints |
| --- | --- | --- |
| (a) `readFile` has closed when it answers | True in the source | Refusals after `readFile`, out of 100 |
| (b) Nothing of ours opens the file outside a turn | False, but harmless as far as known: `stat`, `access`, `readdir`, `append` | The same after each one, and while they are asked all the time |
| (c) One key for every spelling | Not the cause: all paths come from one root | Whether the system spells the temporary folder another way |
| (d) A rename over a file just made or read is let at once | Unknown | Refusals, codes and longest wait |
| (e) A new turn for each try starves | True if a file is held after a read; false otherwise | Tries on the file being read |

The probe also prints where the time of a save goes, by who reads and whether the file is theirs. On another file, more than one try means handles that stay open; one try with slow calls and a slow `immediate` means the loop; slow calls with a quick `immediate` mean the disk or its threads.

**Reads still wait only for `EBUSY`.** Nothing shows that a read met `EPERM`. The real test now prints the code of each failed read, so this can be decided on facts.

**A turn has no limit of time** (see the fourth round). If a call to the disk never answers, what is behind it on that path waits for ever. Letting the turn go would not cancel the call: a rename could land after a newer one and take a save back. A list would hang as well; on `main` it hangs too if the call that never answers is its own read.

**What the key does not see:** symbolic links inside the projects folder, and Windows' short names. Ids are lower case ASCII, so NFC and NFD do not arise for documents. Two ids for one folder also have two locks, on `main` too; one lab per folder (L0d) does not cover it.

**Replacing in another way.** Deleting first leaves a moment with no document. A rename with POSIX semantics would take the place of a file that is open, but Bun 1.3.10 does not offer it: it calls `MoveFileExW`. Kept as it is.

## Windows, fourth round: the test that hung without a word

*On the merge of `aee7072` with `577360d` (`L0a-main-merge.patch`), in order: `L0a-win3-tests`, `L0a-win3-change`. Outputs: `l0a-win3-failing.txt`, `-passing.txt`, `-simulation.txt`, `-mutations.txt`. Nothing here was run on Windows.*

**What Windows confirmed.** The third round holds: in the green run of `e40173a`, 40 saves in 4.5 s under 1120 reads, the slowest 161 ms, no rename refused.

**The cause found is in the test and in Bun 1.3.10, not in `disk.ts`.** The readers looped on `while (on)`, and the test ended them with `on = false`. In Bun 1.3.10 a loop that is already compiled by the optimising tier can go on seeing the old value when the variable had only ever been true and whoever changes it had been waiting for some seconds. The readers never end, the `finally` waits for them for ever, and the line with the facts came after it.

- `bun-1.3.10-flag-not-seen.ts` shows it without the lab. It does not happen every time, nor with that tier off (`BUN_JSC_useDFGJIT=0`), nor in the runs with Bun 1.4.5.
- The test of `aee7072` with one line of the history 10 s late: silent timeout, 3 of 3. With that tier off it passes. The new test passes 3 of 3 with the same delay.
- Pauses of 2 to 8 s, or every rename up to 150 ms slower, did not bring it out in that test.

**Not shown:** that the failed Windows run had a pause that long. The old test could not say. If it had one, the next question is what paused, and the new line answers it by steps.

**It was not our turns.** 8000 runs with refusals at random points and a watchdog, and 45 s of random delays with 30 % refused: none hung. A turn only waits for those asked for before it.

**A limit of time for the disk is written and not included** (`L0a-optional-limit-on-aee7072.patch`): 20 s for each wait, a 503 for whoever asked, and a rename that has not answered keeps its turn, so that it cannot land over a newer save. It was written while the cause was thought to be a call that never answers. With no sign of one, it would add a rule and a sentence for the designer that nothing asks for. It is worth taking if the new line ever names a call without an answer.

**In the product:** a folder where a document should be is no document, for every reader. A restore under another id writes back nothing it could not read: before, a `project.json` that failed to read at that moment was replaced by one holding only its id.

## Links: who owes a folder's flush

*On `d5597db`: `L0a-links-tests.patch`, then `L0a-links-change.patch` (`disk.ts`, and one line in `store.ts`). Bun 1.3.10, Linux.*

**The rule.** A document takes its place only when, for every folder from the projects folder down to the one that holds it, this process has flushed the folder above since that folder has been the one with that name.

**Who owes it.** Every writer that cannot prove it, not whoever made the folder: that one may have failed, stopped, or be still at it. What a process proves is what it flushed itself, so at start it knows nothing. A cheaper true rule was looked for and not found: "flush when made by us" is the defect; a mark on the disk for "flushed" would need a flush of its own.

**How.** `makeFolder` makes what is missing, looks at which folder each one is (`stat`, all at once), and flushes the parent of each it does not know, from the bottom up. A failure refuses the save before the document is touched and is not remembered, so the next writer pays it.

**Two at once.** The memory holds the flush and not a mark, so the second waits for the first's. It is safe to share because each writer saw the folder with its name before the flush began. It is outside the turns and takes none, nor any lock: it adds no way to deadlock, and who writes in other folders does not wait.

**Forgetting.**

| What happens | What is done |
|---|---|
| Moved to or from the trash, restored under another id | `move` forgets the two paths: the same folder may come back by a new link. What is inside keeps its links; under another path it is flushed again, once |
| Erased, or removed and made again, by the lab or by another program; the projects folder replaced | Seen by itself: another `dev`, `ino` or birth time. The birth time is needed: ext4 gave the same number to the folder made next |
| Another program moves a folder away and back, the same folder | **Not seen.** That link is that program's to flush |
| A disk that gives no birth time, and gives the number again | **Not seen** |

**How far up.** To the projects folder and its own name in the one above, and what this process made above it. If a process makes folders *above* the projects folder and stops before flushing them, the next does not know they were the lab's: **not closed**, and it only touches a `FONTLAB_PROJECTS_DIR` whose parents did not exist. To go up to `/` would close it, and would let a failure in a folder that is not ours refuse a save.

**The codes let through** do not change. A folder that cannot be flushed there is remembered as done: it is as good as that disk can, and it is not asked again until it is another folder or the lab starts again.

**Covered:** the projects, their proposals, pieces, histories, `_encargos` and what a restore writes: all go through `writeWhole`. The trash's folder is made by `makeFolder`. **Out:** exported pieces and releases (made again); a read-only store, which writes nothing; Windows, where `flush` does nothing, so there is no memory there either. The move to or from the trash is not flushed by itself, as before: after a power cut the project is whole in one of the two places, and the next save under its new path flushes that link.

**Memory.** One entry per folder written in; those of erased projects stay until the lab stops.

**Costs.** Median of the medians of 8 runs each way, order alternated, on a machine with other work, ms:

| | disk, before | disk, after | memory disk, before | memory disk, after |
|---|---|---|---|---|
| first save of a typeface by this process | 3.6 | 5.1 | 1.2 | 1.9 |
| first save of a piece | 3.7 | 4.7 | 0.8 | 0.9 |
| next saves | 3.1 | 3.6 | 0.6 | 0.7 |
| next saves of a piece | 3.4 | 3.3 | 0.6 | 0.7 |
| list of 40 | 1.8 | 1.8 | 1.9 | 1.8 |

Folder flushes: 2 in a save, before and after; in the first save of a typeface by a process 4, and in the first of a piece after it 5. On Windows nothing is added. Reads and the list do not go through this. 50 readers and 5 writers on one typeface for 8 s, 3 runs each: saves 25, 26, 27 before and 22, 25, 26 after; p99 of reads 77 to 90 before and 84 to 87 after; none failed.

**Tests.** New file `links.test.ts`, 6, none on Windows; each has its own lab. `history.test.ts`, "a project that comes back under another id": it protects that each file is on the disk before its place, and that a restore flushes each folder once and not once per file. It still asks for both, with exact lists: after the last file, the three folders written; before it, the links that are new under the trash, once each. Alone: 8 pass, 6 fail in the two files. With the change: 14 pass. 12 mutations, all caught (`l0a-links-mutations.txt`). A power cut was not tried: the tests see the order of what is asked of the disk.

**Finding 30 is left.** These tests hold and count flushes through `disk.open`, which was already there; to route `mkdir`, `readdir`, `stat` and `access` through `disk` would serve only the report, and is a change of its own.

**L0a2** needs no code of its own: its writes go through `writeWhole`. Merge L0a into it: the import line of `disk` in `store.ts` differs there, so the plain patch does not apply, and a three-way one does.

**Risk.** Low to medium: every save passes here; what can go wrong is a save refused by a folder above that fails, which is what is wanted, or one more wait. **Way back:** revert the change and its tests; nothing on the disk depends on it.

## Reads from memory or from the disk

**Decision.** Yes: documents should be read from memory, as a step of its own after L0a. L0a does not wait for it.

**What was measured.** A prototype of `readJson` that keeps documents and asks `stat` before trusting them. 50 readers and 5 writers on one typeface of 478 kB for 8 s, two runs, on a busy machine:

| | Median save | Saves done | Read, 478 kB | List of 47 |
| --- | --- | --- | --- | --- |
| `241d25b` | 2590 to 3065 ms | 14 to 18 | 1.0 to 1.1 ms | 2.9 to 3.3 ms |
| L0a, this round | 1846 to 2209 ms | 22 to 24 | 0.9 to 1.1 ms | 2.0 to 2.1 ms |
| Kept as bytes, parsed each time | 2063 to 3093 ms | 15 to 17 | 0.8 to 0.9 ms | 1.7 to 1.9 ms |
| Kept parsed | 619 to 779 ms | 52 to 64 | 0.0 ms | 0.7 to 1.3 ms |

**The cost is parsing, not the disk.** Keeping bytes gains nothing. Five writers wait for each other, so a median save is about five saves.

**Why not inside L0a.** A parsed document that is kept is shared, so nobody may change it. Today callers do: with the kept documents frozen, 16 tests in 5 files fail, most of them because someone writes on what they read. Those callers must be corrected first, one by one. That is another change, with another risk, and it would hide what Windows has to tell us now.

**The step (L0a3), after L0a4.**

1. `readJson` gives frozen documents, and the callers that change them make their own copy. It can be reviewed alone and keeps nothing yet.
2. `disk.ts`, and nowhere else, keeps them by path. The writer puts there what it has just put in place, so the lab does not read its own saves back.

- **Kept:** `project.json`, pieces, `proposals.json`, `pair.json`, commissions. **Not kept:** saves of the history, `index.jsonl`, release files.
- **When it is still good:** inode, size, and times in nanoseconds, by `stat`, on every read. A hand edit or a `git checkout` is seen by the next read. What it misses is an edit in place with the same size within one tick of the disk's clock; a file touched in the last two seconds is therefore read again.
- **Memory:** 47 typefaces of 475 kB are 22 MB of text; parsed they take several times that, not measured. A limit by bytes, letting go of the least used.
- **Trash:** a move forgets every path inside the folder.
- **What stays of the turns:** folder moves, the first read of each document, edits made outside, the history. Fewer, and the same code.
- **With the others:** L0b and L0c do not touch it. L0d makes the lab the only writer, but `stat` stays, for hand edits. L0e must repair through `disk.ts`, or the kept copy is found stale by `stat` anyway.

---

# L0a2. A proposal is applied once

**Goal.** A proposal that was applied when the lab stopped is never applied again over what came after.

**The defect (F7, B-finding 5).** Accepting is two writes: the project, then the proposal. A stop in between leaves it applied and still open. Accepting it again applies it over the designer's later work: 8 of 8 on `main`, 16 of 16 on L0a, which makes it twice as likely because each write takes longer.

**Why apart.** L0a changes how files are written and read. This changes what accepting does. It goes directly after, and does not wait for L0b.

**What it does.** The history entry of the save that applies a proposal carries its id (`proposal`, optional), in the snapshot and in the line. `resolve` looks for it first. If it is there, the proposal is marked accepted, with the revision that applied it, and nothing is written in the project. The same for typefaces and pieces. Rejecting one that was applied marks it accepted and answers 409 with the sentence that exists, `proposal already accepted`.

Two details:

- **It looks in the whole history, not since `baseRev`.** The id is unique, so the limit adds nothing, and #37 makes `baseRev` a number that comes with the composition: too high, and it would hide the save that is being looked for.
- **It compares what follows the `~`.** A project that comes back from the trash under another id gives its proposals the new prefix; its history keeps the old one.

**Files.** `history.ts`, `store.ts`, `lettering/store.ts`; new `proposals.test.ts`; two audit rows, copies of the one that exists.

**Test that fails first.** `L0a2-r2-tests.patch` on L0a: 6 of 8 fail (`l0a2-r2-failing.txt`): applied a second time, or rejected though it is in the project. The other two pass and guard: a save that never reached the document does not count as applied. With the change, 8 of 8. No existing test changes. 12 mutations, all caught.

**Measured.** The breaker's loop, two runs of 60 stops: 12 and 4 proposals left open though applied; accepted again, all 16 only noted. The state in between still exists; it no longer does harm.

**What a client can notice.** `/history` and the data of `list_history` have `proposal` in the saves that applied one. After a stop, accepting returns the project as it is now, with `appliedRev` the revision that applied it. An older lab ignores the field.

**Limit.** A proposal left open by L0a or by `main` before this has no id in its save, and is applied again as today. And if the designer went back to an earlier revision after the stop and accepts then, the proposal is noted and not applied: the revision that has it is in the history.

**Merging with #37** (`l1a-piece-undo`, `c9b2110`). Tried: no conflict in code, only the two generated files. #37 changes the line that applies the proposal, so this change does not touch that line: the look goes before it, and so also before #37's 409 for a piece that moved on, which would otherwise hide that the proposal was applied. In the merged tree the types and `--strict` are clean, and the tests of both pass (`lettering.test.ts` of the server and of the browser, and the four files of L0a and L0a2). After both are in, `updateFor` can be folded into that line. `l1b-piece-copy` and `l3a-trash-holds-ids`: the same, only the generated files.

**Risk.** Low. **Way back.** Revert it alone; the field left in the history is ignored.

**Tasks by model.** As in L0a, with the `L0a2-r2-*` patches.

**Kind.** Internal: in normal use nothing changes but the new field.

---

# L0f. Never over another document

*Second version. No patch. On `main` with #40.*

**Goal.** Work made on one document never replaces another one that has its id, by any route, and what was on screen never goes without a copy.

**The defect (S4). It is in `main` today**, with none of the new code:

| How | What happens | |
| --- | --- | --- |
| The lab answers all the time. The file of a typeface changes under it, with the same revision number: a branch of Git, a backup put back, a merge | An ordinary save is accepted (200) and the other content is gone from the document | run on `main` at `577360d`, through the store |
| After a reconnection, the lab has a lower or an equal revision with other content, and there is unsaved work | Saved on top, no conflict | the attack's test, run again on `main`: the same |
| The same with nothing unsaved | The other document takes the place of the one on screen and, 400 ms later, of the copy in `local/<id>`. No snapshot | the same test |
| The file changed for another with the same number; then a proposal for a piece is accepted, or a revision restored (T1) | The other version is in no file of the typeface, its history included | run through the store, by the attack |

All come from one thing: **a revision number is taken for a document.** Two folders, two branches or two labs each count from 1. The same is true of the pieces (read).

## What makes two documents the same

| Candidate | Why, or why not |
| --- | --- |
| The number | Not enough: it is the defect |
| A birth id in the document | Copies share it: a branch and a backup are the same birth with other content. It needs a new field in saved projects. **No** |
| A chain, each save naming the one before | Exact, but a new field in every document and every revision, and old files have none. **No** |
| Number and date | Both are saved already and nearly enough. A merge of Git, or an edit by hand, can keep both and change the content. **No**, since the next one costs the same |
| **A mark of the content** | SHA-256 of the document as the lab reads it, number and date included, 32 figures. Worked out, never stored. It cannot miss a change. **Yes** |

**So nothing changes in saved projects**, and nothing is asked of the owner about them. Cost: 3.1 ms for a document of 707 kB (run by the attack); the samples, of 6 kB at most, 0.01 ms.

## What it does

**In the lab.**

- `markOf(document)` in `documents.ts`: of the parsed document, so spaces and line ends do not count.
- It goes in the answers to `GET` and `PUT` of a typeface and of a piece, in the header `X-Document-Mark`. Not in the body: a typeface's body *is* the document, and a field there would end up saved. The header is added to `exposeHeaders`.
- **One function replaces a document (T1): `replace`, in `history.ts`.** Both stores already end in `saveWithHistory`; `replace` goes round it and becomes its only caller in the lab (the test fixture `live.fixture.ts` is the exception, by name). Inside the turn, in this order: read the document that is there; compare; work out the next one from it; save. It answers with the document, its mark and the mark it came from.

```ts
type Basis = { mark: string | null } | { number: number } | { unsaid: true }   // null: there was none
replace({ folder, path, basedOn: Basis, next: (cur) => document, entry, body })
```

`basedOn` is required by its type, so a new route does not compile until it says what it was made on. A test reads the sources: nobody else calls `saveWithHistory`, nor writes a `project.json` or a piece in the lab. The mark goes in the answers to accept and restore too, in the same header.

**Every route, swept:**

| Route | Goes by | Who asks, and what it sends | With no mark |
| --- | --- | --- | --- |
| `PUT` of a typeface or piece | `replace` | the dashboard: its mark; `null` for a piece it believes new | **Allowed, by number**, as today: a window opened before the change. To refuse would leave it unable to save until reloaded |
| Accept, typeface | `replace` | the dashboard: the mark on screen, after saving what was pending | **Allowed only if the document is the one its own history says**, below |
| Accept, piece | `replace` | the dashboard: its mark, beside `rev`, which stays | the same, and `rev` as today |
| Restore a revision, `POST …/restore` | `replace` | nobody in the dashboard today; tests and scripts | the same |
| Automatic mode: `applyUndrawn`, `compose_lettering` | `replace` | the lab itself: no browser. It puts its patch on whatever is there | the same; when refused, it becomes a proposal, as what changes a drawing does already |
| Accepting what was applied already (L0a2) | writes no document | — | nothing to compare: it is looked at first |
| Create, from a piece, an italic | `replace` | the lab itself: `mark: null` | does not apply: `null` says that there must be no document, and one that is there is the 409. The free id is looked for before, as today |
| Restore from the Trash | the folder moves to a free id | — | the same: never onto a live one (read, `take` with `freeId`). `relabel` writes inside the entry |
| `pair.json`, proposals, commissions | read and written inside one turn | the lab | they hold no work of the designer that a browser could have old |

- **An agent never needs a mark.** It has no route that replaces: its tools propose, or use automatic mode; accepting is the designer's. `apps/mcp` sends no `PUT`.
- **“The one its own history says”:** with no mark, `replace` reads `history/<number>.json`. There and with other content: somebody put another document in its place, and it is the 409. Not there, as in a sample or a typeface that came without its past: allowed, as today. So the tests of `main` that accept and restore with an empty body stay as they are.
- The refusal is a 409, `server.error.document.changed`, with the number and the mark of what is there.

**In the dashboard.** The number, the mark and `saved` are one thing and change together, by one function; no caller can take a number alone, which is what `resume` does. `api.getProject` and `api.lettering.get` return the document with its mark. Then **one rule, `meet`**, for whatever arrives from the lab after a reconnection, a 409 (of a save, an accept or a restore), a return of the events, or an event that does not follow from what is here, for typefaces and pieces:

| What the lab has | Work not saved here | Nothing unsaved |
| --- | --- | --- |
| the mark that this work was made on | it is sent | nothing to do |
| another mark, and the same work as `saved` | its number and mark are taken, and it is sent | they are taken |
| the same work as on screen | it is taken; nothing is left to save | — |
| anything else | **a conflict, whatever the numbers say** | it opens, and what was here is kept first (below) |

- “The same work” is `work` and `sameContent`, which exist: without number or date. A lab with no mark (older) is compared that way alone.
- **What was here goes to a snapshot, unless the lab's number is higher than the one here and its history, from the number here on, holds the same work (T2, T7).** That is the whole rule. It is asked before another document takes the place of the one on screen, or of the copy in `local/<id>` when a typeface is opened, and only if the mark or the content changed.

| The lab's number | Its history, from the number here up to its own | What was here |
| --- | --- | --- |
| higher | holds the same work | nothing: an ordinary step forward |
| higher | does not hold it | snapshot, and its notice |
| higher | cannot be read, or not in 5 s | snapshot, and its notice |
| equal or lower | not asked: a lab that went back may still have the newer files, and writes over them later | snapshot, and its notice |

- It is looked for in order, and the first match ends it: one read in an ordinary step. After 20 without a match, it is a snapshot.
- If the snapshot cannot be kept, the exchange does not happen and the notice of `offerCopy` is shown, as when changing typeface today.
- **The copy in this browser says the right number (T7).** When a save is answered, the number and mark of `local/<id>` are written again with it. Today it keeps those of before the save, and an ordinary step would look like another version.
- **Events say what they follow from (T8).** `project:updated` and `lettering:updated` carry `mark` and `from`, the mark of the document they replaced; `replace` has both. `mark` is the one here: nothing to do. `from` is the one here: as today, with its undo. Anything else, whatever its number: `meet`. From a lab that sends neither: as today. When the events come back, `catchUp` goes through `meet`.
- **Accepting, when the answer is the 409.** `meet`. If what the lab has is an ordinary step forward and nothing is unsaved, it is taken and the accept is sent once more, by itself. Otherwise the conflict or the snapshot has its notice, the proposal stays open, and accepting takes another click, on what is now in view.
- «Conservar lo mío» takes the number and mark of what it was shown against. If that has changed meanwhile, there is a new conflict.
- The copy of a piece in this browser keeps its mark beside its number; one without it is treated as today.

**The words.** `app.conflict.message` says “a newer revision”, which would be false here: it gains the case `another`, for a number that is not higher. **It never says “0 differences” (T13):** `diffProjects` does not count everything that makes two documents differ (a master more, an instance less, notices accepted), so with 0 the count is left out, in the three cases that exist too. The two buttons do not change. A piece keeps its own message, which is true.

**Not covered, said.** Which of the two is right: the designer chooses. A version put there by another program and written over with «Conservar lo mío» is in the history only if its folder brought it. While the lab answers and nobody saves or reconnects, a file changed underneath is not announced; the next save, event or accept meets it. Automatic mode puts its patch on another document that came with no history. Another order of the keys, in a file written by another program, is a false conflict: a question too many. A proposal made on another document with the same number is not shown as out of date; that would take a field in a saved file, and is not proposed. A piece with nothing unsaved goes to its undo steps and not to a snapshot, since pieces have none. The automatic snapshots share the limit of 20 with the designer's own.

**Tests that fail first.** `another.test.ts` in the server, `ghost.test.ts` (the attack's, with its expectations turned round) in the dashboard:

| Test | Today |
| --- | --- |
| The file is changed for another with the same number; a save with `basedOn`: 409, and the file byte for byte. The same for a piece | 200, written over |
| Without `basedOn`: as today | passes: a guard |
| The mark of a `PUT` is that of the next `GET`; written with other spaces, the same; one letter changed, another | — |
| Unsaved work and a reconnection, the lab with a lower, an equal and a higher number: a conflict in the three | saved on top in two |
| … with the same content under another date: no conflict, sent once | passes |
| Nothing unsaved, the three numbers: a snapshot with what was here, and only then the other on screen and in `local/<id>` | no snapshot |
| Nothing unsaved, an agent saved twice while away: no snapshot, no notice | passes: a guard |
| The snapshot cannot be kept: nothing is exchanged | exchanged |
| A typeface opened whose copy in `local/<id>` is not in the lab's history: the same snapshot | written over |
| **Accept a piece, accept a typeface and restore, with the mark of before the change (T1):** 409 in the three, the file byte for byte, the proposal open | 200; the other version nowhere |
| The same three with no mark: 409 if `history/<n>` says otherwise; done if there is none | 200 |
| Automatic mode over a changed file: a proposal, and the file as it was | applied |
| The sweep of the sources; `replace` without `basedOn` does not compile | — |
| Accept while another window has just saved: taken and accepted, one click | passes, blind |
| Here 5, the lab went back to 3 and still has `history/5` (T2): snapshot. After it saved twice more: snapshot | none |
| Here 5, the lab 7 and its history at EIO: snapshot | none |
| Save, close without the last write, an agent saves, open (T7): no snapshot | would be a false one |
| The file changed underneath and an agent saves on it, with a higher, an equal and a lower number (T8): `meet` | taken with an undo only; ignored |
| A master more: the notice without a count (T13) | «0 diferencias» |
| A lab that sends no mark | — |

**Mutations to write:** the mark left out of the turn; compared before the read; the date or the number left out of it; each row of `meet`; “higher” as “higher or equal”; a history that cannot be read taken for a yes; the number taken without the mark; the copy not written again; `from` ignored; accept and restore sent as `unsaid`; the accept sent again without looking.

**What a client can notice.** In normal use, a header. **Kind.** Changes what the designer sees, only when it happens: **waits** for its four texts and question 4. **Risk.** Medium: it is the way of every save. A false conflict asks one question too many; it loses nothing. **Way back.** Revert it, after L0a4; nothing on the disk.

**Tasks by model.** 1. Sonnet: tests, seen to fail; then four commits: `replace`, the mark and the routes; typefaces; pieces; accepting. 2. Haiku: both `tsc`, `extract.ts --strict`, `identity.ts` against `main`, the whole suite. 3. Opus, not the author: review of the head. Targets: `meet` with several windows; an accept between two saves; a route that does not go through `replace`.

---

# L0g. A save never writes over another revision

*New and small. On L0f, in `replace`.*

**The defect (T2).** `saveWithHistory` promises that nothing is replaced by something kept nowhere. When the lab went back to revision 3 and `history/4.json` is still there, from before, the next save writes over it (run by the attack).

**What it does.** Before the save of revision *n*, inside the turn: if `history/<n>.json` is there with other content, it is renamed to `history/<n>.<8 figures of its mark>.json`. One `stat` for each save, which in normal use finds nothing. If it cannot be renamed, the save stops, with nothing changed. A file that cannot be parsed is put aside too, with the date in place of the mark.

**Why not the next free number.** Tried against `appliedIn` on paper: with the document at 3 and the old 4 and 5 left in the list, a save as 6 makes 4 and 5 part of its past. A proposal applied in the old 4 would then be “already applied”, and accepting it would change nothing, without a word. Telling them apart takes a new field in the history. Put aside, the old 4 leaves the list, because the last line of a number is the one that counts, as `look` does today. (If the new line could not be written, the old one speaks for it until the next save of that number. `look` takes such a line from its save only when there is none; here it also does so when a file aside has the same number.)

- Whoever lists reads only `<number>.json`, so the files aside are not shown. `relabel` renames the ids inside them like the others. Git sees them.
- A save that was cut after its first step leaves an *n* of its own; the next one puts it aside. Harmless, and it was work.

**Tests that fail first**, in `history.test.ts`: a document put back to 3 with 4 and 5 there, saved twice: the two old files are there under their marks, byte for byte, and the list has 5 to 0 with the new ones. A proposal applied in the old 4, open again: it is applied. The same content: nothing put aside. The rename refused: an error, the document as it was. The same for a piece.

**Kind.** Internal: nothing is seen, no text. **Risk.** Low. **Way back.** Revert it alone; the files aside are ignored. **Tasks by model.** 1. Sonnet: tests, change, one commit each. 2. Haiku: checks. 3. Opus: review.

---

# L0a4. Nothing is decided with a read that failed

*Fourth revision, on L0f and L0g, with `lw-worker-ends` in `main`. No code yet.*

**Goal.** Accepting a proposal, creating a typeface and forgetting one never rest on a read that failed, nor on a projects folder that is no longer there. L0a5 does the same for the italic and the Trash.

**The defects.**

| | One failure, and | |
| --- | --- | --- |
| A1 | The lab stopped between the document and its line, and later one read of `history/N.json` fails: accepting applies the proposal again, over the designer's later work | run by the attack: weight 77 becomes 111. The same for a piece, and when `history/` itself cannot be listed (read) |
| A2 | The projects folder is renamed, or its disk is unplugged, under a live lab: the list is `200 []`, the open typeface 404, creating one answers 201 in a new folder | run by the attack. The dashboard then drops its copies and says that the typeface is in the trash (read) |
| `freeId` | The projects folder counts as empty: creating «mine» replaces the one there is | run by the reviewer of L0a. **#40 closes it**; the `stat` below is for a listing that leaves one out |

## Accepting (A1)

`readHistory` stays as it is for whoever lists: tolerant. Beside it, `savesOf(folder, upTo, …)` returns `{ saves, unread }`, and `readHistory` is its `saves`. `unread` has the path of each revision whose line is missing or torn **and** whose file is there and cannot be read or does not say its number; and the folder, when it cannot be listed for any reason but ENOENT.

In both `resolve`, for `accepted`:

1. `appliedIn(saves, pid)` finds it: noted, as today, whatever is unread.
2. It does not, and something in `unread` is the folder or a revision **after `prop.baseRev`**: 503, `server.error.proposal.savesUnreadable`, nothing written. The save that applied a proposal always comes after the revision it was made on, so an older damaged one stops nobody.
3. Otherwise, applied.

Rejecting stays tolerant, as L0a2 left it. A number with neither line nor file is a hole, not a failed read, and does not stop: histories trimmed by hand exist. **The way out** of a file damaged for ever is in the sentence: a new proposal is made on the revision of today, after the damage.

**When it is the folder that cannot be listed (S10)**, that is no way out: the next proposal would be refused too. The sentence has another ending for it: check that the lab can read that folder. Nothing can be known without it, so nothing is accepted until then; proposing, rejecting and saving go on. Not only the listing: `history/` replaced by a file is the same case.

The agent only sees “rejected”. That it should be told why is LA's: noted there.

**Not before #42.** It takes a stop between two writes, in the few milliseconds between them, and then a failed read at the accept. After that same stop `main` applies the proposal twice with no failed read at all, so #42 leaves everybody better and nobody worse, and another round of review and of both systems would delay that. It is the first commit of L0a4. For the description of #42:

> **Known limit.** To know whether a proposal was already applied, the lab reads the history. If it stopped just after applying one, before writing its line in the history, and the file of that revision then cannot be read when the proposal is accepted again, it is still applied a second time. `main` does so after the stop alone. The next pull request (L0a4) refuses to accept until that file can be read.

## The projects folder that is gone (A2, S1)

**One door.** New `home.ts`, in the server: everything that lists the projects folder, or writes below it, goes through it. Its one question is *is the folder there, and is it the one we started with?*

- **It knows the folder by its identity**: device, number and birth, `identity` in `disk.ts`, the one that `links` uses.
- **An identity that changes by itself is not another folder (T10).** Some network disks and container volumes give another number at each mount. `home` writes a random value for this run in `projects/.lab.json`; when the identity differs, that file is read, and if the value is still ours it is the same folder: only the identity is brought up to date. The file does not exist in `main`: L0d's patch brings it, to say where the lab is, and it is **a run file like a lock**, not a saved project. It is made new at each start, no project refers to it, and Git ignores it. As L0a4 comes first, L0a4 writes it with that value alone, once the folder has something in it, and brings the line `projects/.lab.*` of `.gitignore`; L0d adds its fields beside, and writes the value again right after its claim. A read-only lab writes none and goes by the identity alone, and so does a lab whose file cannot be written.
- **Something** in it means `_papelera`, or a folder with a valid id that has a `project.json` or a `history/`. Names that start with a dot do not count (S11), nor does an empty folder with a valid id. It stops looking at the first that counts.

| The folder | Never seen with something | Seen before with something |
| --- | --- | --- |
| Not there (ENOENT) | empty: the first start | **503, `server.error.projects.gone`** |
| There, with nothing in it | empty | **the same 503** |
| There, and cannot be read | #40's 503 | #40's 503 |
| There, with something, the same identity | its names | its names |
| There, with something, **another identity** | its names | its names, **after beginning again on it** (below) |

**Who may make what.** This is what keeps a ghost from appearing, more than any check: a folder that is not made cannot be written in.

| Door | Makes | For |
| --- | --- | --- |
| `home.birth(name)` | `<projects>/<name>`, that level alone, never the projects folder. Then it looks at the identity again: if it is another, or gone, what it made is removed (it is empty) and it is the 503 | creating, an italic (whose `pair.json` goes in first), restoring; `_papelera` and `_encargos` the first time |
| `home.inside(id, …parts)` | the levels below `<id>`, one by one, and **only if `<id>` is there** | everybody else: saves, history, pieces, proposals, `build/` |

- With the projects folder renamed, or an empty mount point in its place, `<id>` is not there: `inside` fails, and the answer is the 503. No moment is left between looking and writing.
- EEXIST counts as made, if it is a folder: two saves may make `history/` at once.

**Every writer, swept** (`apps/server`, `pipeline`):

| Writer | Today | Then |
| --- | --- | --- |
| `makeFolder`, by `writeJson` and the Trash | `mkdir` recursive | gone: `inside`, or `birth`. What it did for `links`, the flush of each folder's parent, goes with them |
| `release.ts`: `fonts.css`, the specimen, `release.json`, `qa.json` | `Bun.write`, which makes every folder above | `inside(id, 'build')` once, and `Bun.write(…, { createPath: false })`: ENOENT if the folder went (run on 1.3.10; without it, made) |
| `lettering/tools.ts`, the export | `mkdir` recursive, `Bun.write` | the same, `inside(id, 'build', 'lettering')` |
| `pipeline/fontlab/worker.py`, twice | `mkdir(parents=True)` | `parents` goes: whoever asks has made the folder, and the worker makes only `static/`, `web/` and `variable/` in it |
| `claim.ts` (L0d) | `mkdirSync` recursive of the projects folder | none: it asks `home` first |
| `lettering/encargos.ts` | by `writeJson` | `birth('_encargos')` |

**The scripts write in `out/`, through the worker (T5).** Without `parents` they fail in a clean checkout, CI's build the first. Each makes its folder before it asks, `await mkdir(out, { recursive: true })`, **in the same commit as `worker.py`**. On top of `lw-worker-ends`, where all of them ask through `createWorker`:

| File | Folder |
| --- | --- |
| `scripts/ci-build.ts` | `out/ci/<id>`, after the `rm` that is there |
| `scripts/slice.ts`, `scripts/contract.ts`, `scripts/deco-release.ts` | `out/slice`, `out/contract`, `out/release-<dir>` |
| `scripts/cubierta.ts` | two: `release` and `release-vf` in `out/cubierta` |
| `scripts/fidelity.ts`, `apps/server/src/fidelity.fixture.ts` | one for each family |

Check: `bun scripts/ci-build.ts demo` in a checkout with no `out/`.

A test reads the sources of `apps/server` and `pipeline`, as the one for `writeJson` does: no `recursive` in a `mkdir`, no `Bun.write` without `createPath: false`, no `parents=True`.

**While it is gone** everything of the typefaces is refused with that one sentence, and nothing has to be started again when it is back. Health answers. A write under way fails, which its `.tmp` allows for. A release or a QA under way ends in the 503 and leaves nothing. In the public demo, the same sentence; the path goes to the console only.

**Another folder in its place, with something in it.** The lab **goes on, on the new one, as if it had just started**: it forgets what it remembers of the old one (the folders owed a flush, the letters drawn), and emits `project:changed`, at which every dashboard asks for the list and for its open typeface. It does not refuse, because the two usual causes are good ones: a backup put in place, and the same disk back under another device number. What makes it safe is L0f: no save made on the old one goes over the new one without a conflict. With L0d it also claims the new folder; if another lab has it, this one stops, with the approved line `server.log.folderTaken`. **A swap in the middle of a write (T11):** `replace` asks for the identity before it writes in the history, where it could write over the other folder's own revision, and again before the document. A release and a QA ask before they put anything in `build/` after the worker has ended, and before `release.json` or `qa.json`, the last ones. Changed since the work began: the 503. The browser sends the save again; the fonts are made by the next release.

**When the lab starts (S3, question 2).**

- **(i) Refuse.** `FONTLAB_PROJECTS_DIR` is set and there is no folder there: `server.log.projects.absent`, exit 1, nothing made. Without the variable, the `projects/` of the checkout is made if it is missing, as today. *First run:* `bun run setup` and `bun run dev` are unchanged, since the checkout brings `projects/` with its samples. Whoever wants another folder creates it first, one step, and the line says so; empty is enough, and it gets «Lab Sans».
- **(ii) As today.** Make whatever is missing. *First run:* no step more. But with the disk unplugged the designer finds a sample in place of her work, saves in the ghost, and has two folders to merge by hand; on macOS the ghost makes the system mount the disk under another name, so the lab stays on the ghost (known, not run).

**Recommended: (i).** What it needs: the README's one command, nothing, and one line about the variable in both languages; `.env.example`, a comment; CI, nothing, since no workflow sets it; the two tests in `trash.test.ts` that start a server with it, nothing, since both make the folder first, as the audit's lab does. The check is in `index.ts`, where the variable is read, and not in `createLab`, whose callers give a folder of their own and may go on doing so.

**In the dashboard.** Today a 404 is enough to call `forget`, which stops the saves **and** drops the copies. They become two:

- `stopSaving(id)`: nothing of it is sent any more. It can be undone (`keep`).
- `dropCopies(entry)`: takes **the entry of the Trash** that the lab gave, and nothing else. No caller can drop a copy without having it in the hand. It refuses an entry of another id, or of a lower revision than the one here: that is an older deletion of the same id.

| The lab says | The dashboard |
| --- | --- |
| 503 for the list or the typeface | Forgets nothing and changes nothing. A save is kept in this browser, as with any failure of the lab |
| 404, and `/api/trash` has it | As today: snapshot, `dropCopies`, `dropReferences`, the next typeface, «Está en la papelera» |
| 404, and it is not in the Trash | The typeface **stays open**, with its copies: `projects.missing.message` in the notice that exists for `unsaved.gone`, with «Descargar copia», and without its «Sin guardar.» in front when nothing was left to save. It is not sent again until the lab has it |
| 404, and the Trash cannot be read | Nothing is known: nothing changes |
| **Deleting it from here (S2)** | `stopSaving` first; the copies go with the entry that a 200 brings. A 503: `keep`, and everything as it was. A 404: the rows above |
| **The browser opens and the typeface it had last is not in the list (S13)** | If this browser has a copy, and the Trash was read and does not have it, that copy opens with the notice of the third row, in place of the first typeface of the list. Choosing another in the menu leaves it |

**The rest of the web, swept for a copy dropped or written over before an answer:**

| Where | Verdict |
| --- | --- |
| `Trash.tsx`, `remove` | S2, above |
| `syncProjects` | the table above |
| `resume`, `boot` and `adopt`, by way of the copy in `local/<id>` | S4: L0f |
| `saveNow`, `stash`, `recover`, `goOffline` | right: after a 200, after a snapshot that was kept, or when the lab has the same |
| `backToSaved` | right: the designer asks for it, and it can be undone. The pending copy goes at once, so closing the window ends that undo. As today |
| Pieces: `saveRenamed`, `recoverLeft`, `openLeft`, `findLeft`, `openComposition` | right: each after a new copy is kept, or when the lab has the same |
| Pieces: `replacePiece` | the old one is an undo step; by L0f only after `meet` |

**Limits.**

- An empty folder where a disk should be mounted, **when the lab starts**, cannot be told from a new one: it gets «Lab Sans». The dashboard keeps its work, and L0f protects it when the disk is back.
- The `projects/` of the checkout, moved while the lab is stopped, is made again, as today.
- Two folders where both were worked in are not merged by the lab.
- What the identity costs, one or two `stat` for each write, has not been measured.

## The free id

An id is free when it is not in the listing **and** its own folder is not there when asked by name (`stat`, only ENOENT). One that is there after all is taken, and the next is tried. Any other failure is thrown.

## Reads of whoever is about to write

A read waits **150 ms**, and only for EBUSY; `stat` and `readdir` wait for nothing. That is right for a list, which waits for all of its typefaces, and for the reads inside a save, which the dashboard sends again for 8 s. It is short for creating, joining, restoring, erasing and accepting: nobody sends those again, and the write that follows waits 2.5 s for the same antivirus.

`readJson(path, { sure: true })`, and `ids` and `namesIn` when asked by those five, take the **eight waits, 2.5 s**. For EBUSY everywhere; in Windows also for EPERM and EACCES, which there may be a file on its way out. On the other systems those two are a lack of permission, and are told at once. A wait costs nothing when nothing is held. **The list, the notes and the health never ask that way.**

**One budget for each request, not for each file (S14):** those 2.5 s are given to the request when it begins, and every read takes from what is left. Joining may read every `pair.json` and accepting many revisions, and the dashboard cuts these requests at 15 s. A budget spent is the error of the file it was waiting for. The write that follows has its own 2.5 s, as today.

## The rule for loops

**It stays, and says less.** Run for this revision on Bun 1.3.10, Linux, with other work on the machine:

| What | The loops never end |
| --- | --- |
| The reviewer's script, three modes, 6 s, alone | 9 of 9; later 2 of 3 |
| The same with 1 to 4 s; with three copies at once; with `BUN_JSC_useDFGJIT=0`; on Bun 1.4.5 | 0 of 5; 0 of 3; 0 of 1; 0 of 3 |
| Cut down to two loops | 3 of 3 |
| With one loop; asking an `AbortSignal`; asking a property | 0 of 3 each |
| With `let stop = false` and `while (!stop)` | 2 of 3 |
| Fourteen plainer programs that also ask a `let`, and a tidied version of the script | 0 of 50 (21 of them with three copies at once, which hides it) |

So both were right: the defect is real, and most loops written that way end. What makes the difference is not known. The breaker's eight forms ended too.

- **In `AGENTS.md`, one line:** *In a test, a loop that something else stops asks `going().on` (`watch.fixture.ts`), not a `let` of the function around it: in Bun 1.3.10 it may never end. Why, and when to drop this: `bun-loop.fixture.ts`.*
- **`apps/server/src/bun-loop.fixture.ts`** is the reviewer's script cut down, 6 of 6 on a quiet machine and 6 of 8 at a load of 7, as it is committed (`bun-loop.fixture.ts`, kept outside the repository). It says how to run it and when the rule may go: ten times of ten ending, alone, on a quiet machine, with the Bun of CI. It is for Linux only (`/dev/shm`), says so, and removes its folder at the end. **It is not in CI**, not even skipped: on a busy machine it ends, so a test of it would say nothing either way. It must not be tidied: with `tmpdir()` in place of `/dev/shm` it falls to 2 of 5.
- **The two loops** in `turns.test.ts` and `links.test.ts` change to a promise that is resolved. No test searches the sources for loops: the one proposed missed most forms.
- The comment of `going()` says “may not be heard” in place of “is not heard”.

## Tests that fail first

`absent.test.ts`. Reads of documents are refused once through `disk`, and **each test asserts that its refusal happened**. The folders are real: renamed, emptied, or with a file in their place.

| Test | Today |
| --- | --- |
| Accept, put back `proposals.json` and `index.jsonl`, save weight 77, EIO once on `history/1.json`, accept: 503 with that file, weight 77, the proposal open. Asked again: noted, weight 77 | 200, weight 111 |
| The same with `history/` replaced by a file: the ending of the folder, also for a proposal made after. And the same two for a piece | the same (read) |
| The damaged file is of a revision before `baseRev`: accepted. After it: refused; rejected and proposed again, accepted | passes; 200; — |
| The projects folder renamed: list, get, history, proposals, trash, create, save, restore, propose, a piece: 503 with the sentence, and **no folder at the old path**. Renamed back: everything as it was, without a new start | `200 []`, 404, 201 |
| The same with the folder there and empty. And one that has only `_papelera`: an empty list | `200 []`; passes |
| The folder goes while a save is between its snapshot and its document: an error, and no folder made | makes it |
| **The folder renamed, then emptied, during a release, a QA and the export of a piece:** no folder made, still 503 (S1) | makes it, and the 503 would end |
| Emptied but for `.DS_Store` and `.lab.lock`; and with an empty `mine/` left: 503 | `200 []` |
| Another folder with other typefaces put in its place: they are served, one event, and a save made on the old one is a conflict | written over when the number is the same |
| The same folder renamed and renamed back: nothing begins again | — |
| The identity changes at every question and `.lab.json` has our value (T10; `identity` replaced): saves go on, no event. With another value, or none: begins again | — |
| Swapped after the save began and before its history (T11): 503, the other folder byte for byte. Swapped while the worker makes the fonts: 503, no `release.json` | written there |
| `scripts/ci-build.ts` with no `out/` (T5) | passes: a guard |
| The variable names a folder that is missing: the line, exit 1, nothing made. Empty: «Lab Sans». Without the variable and with no `projects/`: «Lab Sans» | made; passes; passes |
| The sweep of the sources | finds the writers of the table |
| The listing leaves «mine» out though its folder is there: creating it gives `mine-2`. The listing is replaced with the module, in a process of its own. `stat` refused: an error | replaces it |
| EBUSY for 1 s on what `accept` reads: done. EBUSY for 1 s in a list: answered in under 0.5 s | an error; passes |

In the dashboard, `safety.test.ts`: the list says `[]` and the typeface 404 with the Trash empty: **the copy, the pending one, the snapshots and the references are there**, the notice, nothing sent; the same with the Trash at 503; with it in the Trash, as today; the list at 503: nothing is dropped and the sentence of the lab is not lost; after a reconnection, the same. **Deleting it (S2)** with 503, and with 404 and the Trash empty: `local/`, `open/` and `ref/` are still there, and it saves again; with an older entry of the same id in the Trash, the same. Opening the browser with its last typeface nowhere: its copy opens, with the notice (S13).

**Mutations to write:** each condition put back as it was; `> baseRev` as `>=` and dropped; the folder left out of `unread`; “seen” never set and always set; the empty folder left out; `recursive` put back; the second look of `birth` dropped; another identity taken for the same; the value of the run not read, and taken always for ours; the question before the history dropped; a name with a dot counted; the budget given to each file; `dropCopies` with any entry; `forget` on a 404 alone; the eight waits given to the list and taken from `accept`.

**What a client can notice.** In normal use, nothing: one `stat` when something is created, and one request to the Trash when a typeface disappears. When something fails: a 503 with its sentence where there was a wrong 200, 201 or 404.

**Kind.** Changes what the designer sees, only when something fails: **waits** for four texts and question 2. Until L0e1 gives refusals their two languages, each is written in the language of its neighbours: English for the folder, as #40's, and for the terminal; Spanish for the other two.

**Risk.** Medium: a lab that refuses everything by mistake is a lab that cannot be used. It takes a folder seen with something and now absent or with nothing left in it. **Way back.** Revert it, after L0a5; nothing changes on the disk.

**Tasks by model.**

1. Sonnet: five commits, each with its tests seen to fail first: accepting; `home.ts`, every writer, `worker.py` and the scripts; the start; the dashboard; the free id, the longer waits, the rule and the fixture. `extract.ts`.
2. Haiku: both `tsc`, `extract.ts --strict`, `scripts/identity.ts` against `main`, the whole suite on both systems, `ci-build` in a clean checkout.
3. Opus, not the author: review of the head. Targets: a writer that the sweep misses; beginning again on another folder with work under way; `inside` beside the flushes of `links`.

---

# L0a5. The italic and the Trash never decide with a read that failed

*Fourth revision. On L0a4.*

**Goal.** The same, for whoever creates, joins, deletes, restores or erases.

**The defects.**

| Where | One failed read, and | |
| --- | --- | --- |
| `pairAt`, by `single` | no pair: a second italic is made and the pair is written over | run by the reviewer of L0a |
| `companion`, by `single` | the other half cannot be read: no companion, and the same | read |
| `recover` (A3) | the entry is moved, and then the project is read again: 500 with the restore done, and 404 “not found” when asked again | run by the attack |
| `relabel`, the names in `lettering/` and `history/` (A4) | the folder counts as empty: pieces and saves come back naming the old id | read |
| `relabel`, `build/release.json` (A5) | the move is refused once: the next QA checks **the other typeface's** fonts and signs the result as its own | run by the attack, up to the QA itself |
| `relabel`, cut twice with two ids (A6) | the first id stays inside for good | run by the attack |
| `relabel`, `project.json` | gone between the check and the read: a project that is only `{ id }` | read; only another program can do it |
| `describe`, by `take`, `erase`, `put` | 404 of an entry that is there; `null` in the answer of a deletion that was done | run; read |
| `trash.list` | an empty trash | read |
| `usersOf`, pieces | the warning before deleting a typeface leaves out the pieces that use it | run by the attack |

**What it does.**

| Where | Change |
| --- | --- |
| `companion(id, sure)` | For `single`. **Its own `pair.json` damaged:** the repair, below. **It cannot be read:** stop. **No pair:** nothing else is asked, so no other family is ever stopped. **A pair:** the half with the same token is the companion, also when its `project.json` cannot be read (its id then stands for its name). None in the lab: **look for the token in the Trash**; found there, the answer is certain and creating goes on, with the warning the dialog already has. In neither place, and some other `pair.json` is damaged: the repair, for that one. Only when it is in neither place **and** some `pair.json` is still not known does it stop, with that file |
| `take` | Reads everything it needs with `sure` before writing anything: the entry, the project, its proposals, every name in `lettering/` and `history/`. One that fails: `server.error.trash.entryUnreadable`, with the file, and the entry as it was. It returns the project it restored, and `recover` answers with it instead of reading again |
| `relabel` | Before its first write it leaves `restoring.json` in the entry with **every id tried**, which the next try adds to `was`; removed before the entry leaves the Trash. If it is there and cannot be read, stop, as with any read of `take`. `build/release.json` that is there and cannot be moved: stop, with the sentence that exists for a folder another program has open, `server.error.trash.folderLocked`; “cannot be read” would be false. `project.json` absent: an error |
| `put` | What it answers is read **before** the move; if the project cannot be read, nothing moves. A pair that cannot be read does not stop a deletion: it is only information there |
| `take`, `erase` | A read that fails is that failure, not a 404. A damaged entry answers as today |
| `trash.list` | #40's 503. One entry that cannot be read is left out, as today, and is L0c's to note |
| `usersOf` | A piece or a list that cannot be read is an error. The dialog already has its words for not knowing (`uses === 'unknown'`) |

- **Why the Trash is asked (A7).** The usual case of a pair with nobody in the lab is an upright whose italic is in the Trash. Without this, one damaged file of an unrelated family would stop it for ever.
- **What only looks stays tolerant** and is L0c's to note: `list()`, the pairs of the list, `companion` for a release (said to L2: a release without its italic, for one failed read, should say so).

## A damaged pair, put right by the lab (S5, S6)

Nobody is told to repair or delete a file, and there is no button. `pairs.ts`, `mendPair(id)`, runs only when someone creates or joins an italic and a damaged `pair.json` stands in the way, inside the turn that creating already takes. **Damaged** is a file that was read whole and is not a pair. One that could not be read is not damaged, and is never touched.

The pair is written twice, once in each half, with the same token. So what one file lost, the other still has. **The token is the only proof.** A family name is not (T3): nothing makes names unique, and a loose italic that lost its own upright may share one.

First, the token of **every** typeface of the other kind, in the lab and in the Trash, is looked for in the damaged file, **whether its pair is answered or not** (T4): a folder copied by hand answers for the real one and would hide it.

| What is found | What the lab does |
| --- | --- |
| The token of one, which no typeface in the lab answers. The usual case: the marks of a Git merge, or a file cut after the token | **Rebuilds it**, with that token |
| The token of one, which another typeface in the lab answers | **Stops**, and names both: the other one may be a copy. If it is, moving it to the Trash leaves the first row |
| The tokens of two or more: two branches each made an italic | **Stops**, and names them |
| No token of anybody's, and there are typefaces of the other kind that nobody answers, or whose `pair.json` is damaged too | **Stops**, and names them. The designer joins the right one |
| No token of anybody's, and nobody of the other kind is loose; every other pair was read | Nobody claims this typeface. The file is put aside, and creating or joining goes on |
| Some `pair.json` cannot be read | Stops, with that ending. Nothing is concluded from a pair that was not seen |

- **The way out is on screen already.** The candidate's own menu has «Unir con su redonda…». When a person joins two typefaces she has said which they are: a damaged file in either is put aside, and `tie` writes both. If the damaged file proves another pair, that one is rebuilt first and the answer is the ordinary “already has an italic”.
- **Nothing is lost.** The damaged file is first copied, byte for byte, to `pair.json.unreadable-<date>`, and only then written. Git does not ignore that copy.
- **After a rebuild** what was asked is decided as usual: creating a second italic is refused, because now it is known that there is one. The other half is never written by a repair.
- **The marks of Git.** L0e2's rule is that a document with them is never touched, since both versions may hold work. A pair holds none: it is a token that the other half confirms. This is the only exception, and it is part of question 1.
- **Limit.** An upright whose damaged file shows no token, beside an italic that lost its own upright for good and is not hers: the lab cannot tell and goes on refusing to create an italic for it. Everything else of that typeface works.

**The other reads that the attack listed, each in its place.**

| Read | Where it goes |
| --- | --- |
| `store.list()` at the start: “Lab Sans” beside a damaged only typeface | L0e1, `vacant()` |
| `proposalById`, both: a false 404 | L0a5: the failure is thrown. One line each, and it writes nothing |
| `companion` for a release | L2, as said |
| The list of pieces without one of them; `readJson` with a folder in the file's place | left: nothing is lost |
| `proposals` in the web's `lettering.ts`, two places | L0e1b: the list there was is kept |
| `saveNow`, a 409 whose read fails | L0e1b (R4) |
| `openSketch`: a sketch that cannot be read is replaced by a new one; `localOf`, `ownPiece`, `unsavedUnder` | **L1**, not here: they are the browser's own store, another code and another test. The sketch is the only one that loses something: none is written over until the old one has been read |
| `apps/mcp`, `api()`: a 200 whose body is cut is a success with nothing in it | **LA**: an error for the agent, with “it may have been done: look before you ask again” for a write. Its words are LA's |
| `apps/mcp`, `available()` | left |

**Tests that fail first**, in `absent-trash.test.ts`, with the same two rules: a real folder or a refusal through `disk`, asserted.

| Test | Today |
| --- | --- |
| EIO once on the upright's `pair.json`, then `POST …/italic`: an error with that file, one italic, both `pair.json` byte for byte. Asked again: 409 | 201 and a second italic |
| The same on the italic's `pair.json`. On the italic's `project.json`: 409, with its id for a name | 201 |
| A damaged `pair.json` of another family: an italic is made for a typeface with no pair, **and for one whose italic is in the Trash** | passes; passes |
| The upright's `pair.json` with Git's marks and the italic's token inside; then `POST …/italic`: 409 that names the italic, the pair whole again, the copy byte for byte. The same with the italic in the Trash | 201 and a second italic |
| **Empty, and one loose italic of the same name (T3):** 503 with its name, nothing written. Both files empty: the same | 201 |
| **The upright's folder copied by hand, then its `pair.json` with Git's marks (T4):** 503 that names the italic and the copy; no second italic. The copy moved to the Trash and asked again: 409, the pair whole | 201 |
| Two tokens in the file; two loose italics and no token: 503 with their names, nothing written. Then joined by a person: done, the copy left | 201 |
| No candidate: 201, and the copy left. The same with another `pair.json` at EIO: 503, nothing written | 201 |
| Stopped between the copy and the new file: asked again, done, and one copy | — |
| `take`, three refusals, one test each: the first read of the entry, the second, and the one after the move | 404; 400; 500 with the restore done |
| `lettering/`, then `history/`, replaced by a file: an error with its name, the entry byte for byte as it was; put right, every file has the new id | restored, with old ids |
| `build/release.json` that cannot be moved: an error, still in the Trash. Then QA after a good restore: only paths of its own folder | restored, with the other's paths |
| Three tries with two ids (A6): no file names the first | `mine-2~…` inside |
| A deletion with EIO on the **second** read of any `project.json`: an answer and an event with their entry. With EIO on the first: nothing moved | `null`; passes |
| `erase` with EIO: not a 404. `_papelera` replaced by a file: 503. `usersOf` with EIO: an error, and the dialog says that it does not know | 404; an empty list; `[]` |
| After each refusal, the same request again: done | — |

**Mutations to write:** each condition put back; the search in the Trash dropped; `companion` stopping for a typeface with no pair; `restoring.json` not written, and not removed; each row of `mendPair`; only the pairs that nobody answers searched; a name taken for proof; the copy left out; a file that could not be read taken for damaged.

**Kind.** Changes what the designer sees, only when something fails: **waits** for two texts and question 1. **Risk.** Low to medium: it refuses where it went on. **Way back.** Revert it alone; a `restoring.json` left in the Trash is ignored.

**Tasks by model.** 1. Sonnet: four commits, tests first: the italic; the repair; restoring; deleting, erasing and the pieces that use a typeface. 2. Haiku: as L0a4. 3. Opus, not the author: review, above all a restore that can never finish and a pair rebuilt without proof.

---

# L0b. A stop waits for the saves under way

*Second version, on `l0a2-accept-once` at `bbf5e4f`. The code is in the patches and is not repeated here.*

> **Decided.** Internal: it may be merged once green. Its two terminal lines are approved. Its loops in tests follow the rule of L0a4. `STOP_LIMIT` went from 5 to 8 s in this revision.

**Goal.** Ctrl-C, a closed terminal or a `kill` lets the saves that had begun end, and their answers leave.

**The defect (F1).** `shutdown` calls `process.exit(0)` at once. With 40 saves of pieces in flight and a SIGINT, five runs of five on 8f507c2 left 11 to 39 pieces with their history written and no document. L0a no longer leaves a cut document; the save is still lost, and the browser gets no answer. SIGHUP is not listened to.

**What it does.**

| File | Change |
| --- | --- |
| `locks.ts` (new) | One table of turns in place of three copies of `withLock`. It forgets finished keys, and `idle(quiet)` says when nobody has written for that long |
| `stop.ts` (new) | `stopOf(lab, server)`: workers told that the end is near, no new requests, wait for `idle(50)`, `STOP_LIMIT` (8 s) at most, then `lab.stop()` and exit 0. The constant is exported: L0d's wait is made from it |
| `worker.ts`, `ir.ts`, `lab.ts` | `leave()`: from then on a process that ends is not said, its job is not answered, and no other is started. Ctrl-C reaches the drawing processes too, and `main` says `ended by itself with code 130` |
| `index.ts` | SIGINT, SIGTERM and SIGHUP |

**What is said.** Nothing in a normal stop. When a save takes more than 0.5 s, one line says what is waited for and that another Ctrl-C does not hurry it; when the limit passes, one more. The second signal is ignored because one Ctrl-C under `bun run` arrives twice, 1 ms apart.

**Not in scope.** Releases and QA are not waited for: they last minutes and can be made again. `bun --watch` replaces the program without a signal: L0a is what protects there. With SIGTERM to an outer `bun run` alone the server is not told, as on `main`; L0d then says where it is.

**Depends on.** L0a and L0a2. The worker tie also touches `kill()` in `worker.ts`: a line or two to merge, whichever goes second.

**Test that fails first.** `stop.test.ts`, 8 tests: `idle` with overlapping saves; the second signal ignored; the line, once; the limit; silent workers; and a real process told by SIGINT twice, by SIGTERM and by SIGHUP while it saves. Alone it cannot load (`Cannot find module './locks'`). The three with a real process need nothing new and are the defect itself.

**Mutations.** 18, all caught.

**What a client can notice.**

| What | Before | L0b |
| --- | --- | --- |
| *In normal use* | | |
| Ctrl-C in a terminal, a drawing process alive, 5 rounds each | 18 to 22 ms, code 0, only `^C` | 60 to 68 ms, code 0, only `^C` |
| *When a save is under way* | | |
| The save and its answer | cut | ended; the answer arrives |
| The stop | at once | when it ends, 8 s at most |
| The terminal | nothing, or `ended by itself with code 130` | nothing under 0.5 s; then the line |
| The terminal is closed | the process is ended | the same as Ctrl-C |

**Kind.** Internal, decided by the owner. In normal use the terminal shows the same and the stop takes some 45 ms more. The line appears only where `main` was losing a save.

**Risk.** Low. A save that never ends delays the stop 8 s. **Way back.** Revert it, after L0d and L0c.

**Putting it on the new head.** Line by line where taking a side is wrong. After it, run `links`, `turns`, `history`, `stop`, `absent` and `absent-trash`.

| Where | What to write | Wrong if | Caught by |
| --- | --- | --- | --- |
| first lines of `createStore` | **both**: `answerFor(root)`, then `const { withLock, idle } = createLocks()`. The local `locks` and `withLock` go | L0b's side: `answerFor` is lost, with types clean, and the folders above a document are no longer flushed | today one test, in `links.test.ts` (run: 32 of 33). **Add another**, in `documents.test.ts`, which L0b runs anyway: the first save through a real store, listening to `disk.open`, flushes the projects folder and the one above. Not in Windows |
| `home.ts` | L0a4's, untouched. Its second look before a document is put in place stays inside the turn that `locks.ts` now gives | outside it: a folder changed between the two | “the folder goes while a save is…” |
| end of `createStore` | keep `reads`, `writes`, `reader`. `withLock` and `idle` go in `reads` | L0b's `return`: a read-only lab can write | `readonly` tests in `server.test.ts`; the type of `reader` |
| type `Lab`, `lab.ts` | keep `reader`; add `leave` | theirs | types |
| `lettering/store.ts`, `encargos.ts` | the local locks go; keep the imports of `refusing` and `ACCEPT_OUTDATED` | — | types |
| `stop.ts` | `STOP_LIMIT = 8000`, and its comment: *a save is up to three writes, and each waits up to 2.5 s for a file that another program holds* | 5 s: such a save is cut at the end | a test: three renames held 2.4 s each, a signal, and the save is answered |

**Patches.** `L0b-r2-tests.patch`, `L0b-r2-change.patch`, `L0b-r2-audit.patch`, in that order. Output of the tests alone and with the change: `l0b-r2-failing.txt`, `l0b-r2-passing.txt`.

**Tasks by model.**

1. Sonnet: a branch from the one before; apply `L0b-r2-tests.patch`, run it, see it fail as in `l0b-r2-failing.txt`; commit. Apply `L0b-r2-change.patch` and `L0b-r2-audit.patch`, run `bun scripts/copy-audit/extract.ts` and the other generators of the audit, commit. Open the pull request with the table above.
2. Haiku: both `tsc`, `extract.ts --strict`, `scripts/identity.ts` against `main`, the whole suite.
3. An Opus who did not write this: review. Suggested targets: the rebase of `store.ts` (L0a's `using` and its turns beside the one table of `locks.ts`); a save that begins as the signal arrives; Windows, where closing the console is not SIGHUP.

---

# L0c. Traces

*Second version, on L0b.*

> **Decided.** L0c repairs nothing. “Repair without asking” is the owner's yes to L0e2.

**Goal.** What the lab could not read, whom it refused and what died are known, by whoever looks at the console and by whoever asks `/api/health`.

**The defect (F1, F9, F16).** `list()` swallows a project it cannot read: it vanishes without a word. One file holding `{}` does the opposite: `GET /api/projects` answers 500 and the server does not start. A refused save leaves no line. A drawing process that dies leaves one and is forgotten.

**What it does.** `documentsOf(root)` (`notes.ts`) is the one way for the store, the pieces, the commissions and the trash to read a document or the names in a folder. It remembers what could not be read. `/api/health` lists it:

| Code | Data | When |
| --- | --- | --- |
| `document.unreadable` | `path`, `reason`: `damaged`, `invalid`, `held`, `denied`, `failed` | `held` only for EBUSY, or on Windows; `denied` for EPERM and EACCES elsewhere (finding 12) |
| `document.missing` | `path`, `saves` | A project folder with no project: a stop inside `create` (finding 20) |
| `folder.unreadable` | `path`: `.` or `_papelera`, `reason` | The projects folder or the trash |
| `worker.restarted` | `worker`, `times`, `at` | A drawing process that ended by itself |

- A note is a code and its data, never a sentence.
- One line in the console for each document and reason, not one for each reader.
- A note goes away when somebody reads the document well, or as soon as its file is not as it was.
- One bad project never hides the others.
- The 409 line says which revision was sent and which there is.
- A read-only lab gives an empty list.
- Finding 14: a revision whose line and snapshot are both unreadable stays a line in the console (L0a) and a refusal on opening it (L0e1). No note.

**Finding 18: what the browser does with 500 and 503.** The same with both. Any status of 500 or more is tried again for 8 s; then a save shows «El laboratorio falló al guardar. Tus cambios siguen aquí.» and keeps a copy, and a read of the list goes offline. The server's sentence is not shown for either. No sentence changes here; L0e1 does it.

**Depends on.** L0b (`leave`, shared lines), L0a4 and L0a5: what they make throw is what L0c notes. Its `documentsOf` goes inside their readers, with the same rule.

**Test that fails first.** `traces.test.ts`, 10 tests. Alone it cannot load (`refusalOf` is not in `disk.ts`).

**Found in this round.** The processes that draw are one set for all the labs of a process. With other test files before it, `traces.test.ts` saw the notes of workers that those files had stopped, and seven tests failed, one of them L0e1's. The tests now look only at the notes about files.

**Mutations.** 25, all caught; two needed a new test.

**What a client can notice.**

| What | Before | L0c |
| --- | --- | --- |
| *In normal use* | | |
| `/api/health` | `ok`, `readOnly`, `preview`, `batch` | the same and `notes: []` |
| The list of 47 projects, median | 1.3 to 1.5 ms | 1.4 to 1.8 ms (2.2 in a later run on a loaded machine) |
| *With a file that cannot be read* | | |
| `GET /api/projects` with a `project.json` of `{}` or `{"masters":[],"meta":{}}` | 500, and the server does not start | the others |
| `GET /api/projects/x` of that project | 200 with `{}` | 500 |
| The console | nothing | one line for each |

No tool, parameter, description or answer of an agent changes.

**Cost of `notes`**, which LA asks for every 5 s: 0.0003 to 0.002 ms with none or one, 0.019 to 0.024 ms with 20. It reads no document and no folder: one `stat` for each thing noted. It answers 200 whatever it lists.

**Kind.** Internal. The one thing to judge: with a damaged file the list now answers. Nobody relied on the 500.

**Risk.** Medium: every read of a document passes through here. **Way back.** Revert L0d, then this; `/api/health` loses a field that only L0e1 reads.

**Putting it on the new head.** L0c was written before #40, L0a4 and L0a5, and **swallows again what they close, with types clean and sometimes with no conflict** (B1). The rule: keep the line that is there and change only the reader inside it. `documents.names` throws the bare error, so the 503 and its sentence stay around it. After **each** row, run `absent.test.ts` and `absent-trash.test.ts`.

| Where | L0c brings | Write | If L0c's line is taken | Test that fails |
| --- | --- | --- | --- | --- |
| `home.ts` | not in L0c | L0a4's, with `documents.names` inside in place of `readdir`. Where the rows below say `ids()`, it is `home.ids()` | — | “the folder renamed”, all |
| `freeId` | `documents.names(root).catch(() => [])` | `ids()`; and the `stat` | the projects folder counts as empty: a typeface is replaced | “the folder renamed: create”, and #40's own |
| `list` | `documents.names(root).catch(() => [])` | the same `ids()` | an empty lab: `200 []` | “the folder renamed: list” |
| `get` | `documents.read(projectFile(id), asProject)` | that, and `await ids()` before the 404 | 404 of a folder that is gone | “the folder renamed: get” |
| `pairOf` | `documents.read(…).catch(() => null)` | two: that one for the list and the release; `documents.read(pairFile(id), pairIn, { sure })` with no `catch` for `single` | a second italic | “EIO once on the upright's `pair.json`” |
| `companion` | only the call to `pairOf` | L0a5's, with its search in the Trash | the same | “… on the italic's `pair.json`” |
| `describe` | `.catch(() => null)`, twice | for the project: no `catch`; it is `list` that leaves the entry out. For the pair: `null` only in `list` and `put` | a false 404; `null` after the move | “`take`, the first read”; “a deletion, the second read” |
| `trash.list` | `documents.names(bin).catch(() => [])` | #40's 503 around `documents.names(bin)` | an empty Trash | “`_papelera` replaced by a file” |
| `ids` of the Trash | not in L0c | the same 503 around `documents.names(bin)`, with `sure` | an id that the Trash holds is given out | #40's own |
| `take`, `relabel` | `documents.read` with L0c's readers | L0a5's order and `sure`, with those readers | A3, A4, A6 again | “`take`, the one after the move”; “three tries” |
| `readHistory` | not in L0c | `savesOf` as L0a4 leaves it | — | “EIO once on `history/1.json`” |
| `born` | `making.add(free)` … | `making`, **without** its `mkdir`; #40's check of `made.id` goes before it | ours whole: a typeface being born is noted as missing | `traces.test.ts` |
| end of `createStore` | a `return` of its own | `documents` in `reads` | a read-only lab can write | types; `server.test.ts` |
| type `Lab` | `notes` | keep `reader`, `notes` and `leave` | — | types |
| `trash.ts`, `encargos.ts`, `lettering/store.ts`, imports | its own | add what they use of `home`, the move in turn, `refusing`, `ACCEPT_OUTDATED` | — | types |

`documents.read` and `documents.names` take `{ sure }` and pass it on: the eight waits are for whoever is about to write. **A note never waits for them**: a document held by another program is noted after 150 ms. When the folder itself is gone, L0c notes one `folder.unreadable`, not one for each typeface.

**Patches.** `L0c-r2-tests.patch`, `L0c-r2-change.patch`, `L0c-r2-audit.patch`, in that order. Output of the tests alone and with the change: `l0c-r2-failing.txt`, `l0c-r2-passing.txt`.

**Tasks by model.**

1. Sonnet: a branch from the one before; apply `L0c-r2-tests.patch`, run it, see it fail as in `l0c-r2-failing.txt`; commit. Apply `L0c-r2-change.patch` and `L0c-r2-audit.patch`, run `bun scripts/copy-audit/extract.ts` and the other generators of the audit, commit. Open the pull request with the table above.
2. Haiku: both `tsc`, `extract.ts --strict`, `scripts/identity.ts` against `main`, the whole suite.
3. An Opus who did not write this: review. Suggested targets: a project deleted or restored while the list is read; a note that stays when it should not.

---

# L0d. One lab per projects folder

*Fourth version, on L0c. The claim is the patch; the start and the port have no patch yet.*

> **Decided.** A second lab on the same projects folder does not start, and its lines are approved. **Waits** only for the six lines at the top. One change in the patch of the claim: it does not make the projects folder (`mkdirSync` goes); `home` has it, or the lab does not start.

**Goal.** Two labs never write in one folder, and a lab that does not start says why, once, and holds nothing.

**The defect (F9).** Two servers on one folder, each with its own locks: the same revision saved through both, 40 rounds, three runs on 8f507c2: 24, 15 and 20 times both answered 200 and one save was gone.

**What it does.** `claim.ts`: at the start, before anything is read, the lab takes a lock on `projects/.lab.lock` (SQLite, `BEGIN IMMEDIATE`: the system lets go when the process ends, however it ends). `.lab.json` beside it says who has it.

- **It waits for one that is leaving** (finding 10): `CLAIM_WAIT = STOP_LIMIT + 1000`, 9 s, trying every 50 ms. After 0.5 s it says so.
- **Whoever takes the claim removes the old `.lab.json` at once** (finding 11), and writes its own when it listens. In between, the refusal names nobody instead of the wrong process.
- **Refused:** one line, exit code 1.
- **A folder that cannot be locked:** the lab warns and goes on, and health has `folder.unclaimed`.
- A read-only lab takes no claim and can stand beside another.

## A start that fails lets go (T5)

With `--watch`, a process that fails while starting stays alive, and with it the claim: whoever comes next is refused by a lab that serves nobody. Not only when `listen` fails: a full disk or an unreadable folder between the claim and `listen` does the same (run, with a stand-in, in the attack).

**One `try` from the claim to `listen`**, in `index.ts`: `createLab`, the first typeface, `createApp`, `listen`. On any failure: the line `server.log.startFailed`, the error itself after it as `app.onError` does, `claim.release()`, `process.exit(1)`. What counts is the exit: the system lets go of the lock, and `--watch` does not start it again. No process number is checked.

- `{reason}` goes through `logSafe`. The lines of the port end the same way, without the error after them.
- What #40 and L0e1 let through (no first typeface because the folder cannot be read) is caught before and does not end the start.
- **The price:** while somebody edits the server, a mistake between the claim and `listen` ends the whole `bun run dev`, where today the next save of the source brings it back. A line says why. It is worth it: the other choice is a lab that serves nobody and refuses the next.
- Run by the attack under `bun --watch` on 1.3.10: `process.exit(1)` in the `catch` ends it for good; a bare `throw` leaves it alive.
- A failure after `listen` is not this: that lab serves, and rightly keeps its claim.

## The port (T6)

New `port.ts`: `listenOn(serve, { host, port, wait = PORT_WAIT, quiet = 500 })`, with `PORT_WAIT` 6 s. It is the same for a read-only lab, which has no claim.

0. **`PORT` is looked at first**, before the claim (P4): a whole number from 0 to 65535, else `server.log.port.invalid`, exit 1. Today `abc` listens on a random port and `70000` on 65535, without a word (run by the attack). 0, any free port, is what the tests use; the sentence does not offer it.
1. Try to listen. If it works, done.
2. If it does not and the error is not `EADDRINUSE`: `server.log.port.address`, and end.
3. **`EADDRINUSE` from `Bun.serve` is not to be trusted.** In 1.3.10 it says so too for an address this machine does not have and for a name that does not exist (run, and again by the attack). So the same address is asked for once more with `node:net`, which tells them apart: `EADDRINUSE`, go on; it listens, close it and go back to 1; anything else, `server.log.port.address`. It gives no code for a name that does not exist: `{code}` is then `none`.
4. Ask who is there.

| Who answers | What is done |
| --- | --- |
| A lab | `server.log.port.lab`, exit 1, at once: waiting cannot help |
| Something else | `server.log.port.taken`, exit 1, at once |
| Nobody: refused, or it takes the connection and is silent for 1 s | Back to 1 after 100 ms, until 6 s from the first try; then `server.log.port.taken`, exit 1 |

An orphan worker that holds the port on Windows is the silent case: the system takes the connection and no program reads it.

**Which folder the other lab serves (P1).** The claim is asked first, so an ordinary lab never reaches `port.lab` because of another ordinary lab on its own folder. Whoever reads the line has one of these in front:

| Starting | Answering | `{folder}` | “Or have both”? |
| --- | --- | --- | --- |
| ordinary | ordinary, another folder (two checkouts): **the usual case** | another | yes |
| ordinary | read-only | same or another | yes, and it says “(read-only)” |
| read-only (`share:prep`) | the working lab beside it | same | yes: it writes nothing |
| read-only | read-only | same or another | yes |
| ordinary | ordinary, from before L0d | it does not say | **no**: it may be the same folder, and that lab holds no claim |
| ordinary, on a folder that cannot be locked | ordinary, the same folder | same | **no**: the lock is just what is missing |

- **The mark.** `/api/health` gains `folder`: the first 12 hexadecimal figures of a SHA-256 of the device, number and birth of the projects folder (`identity` in `disk.ts`), worked out when the lab takes its claim, and again when `home` sees a folder come back or change. **Health only reads it from memory and never touches the disk**: L0e1b asks health whether the lab is alive, and on a network disk that hangs a live lab would seem lost. It is the folder itself and not its path: two ways of writing the same path, or a link, give the same mark, and nothing can be read or guessed from it. So it is given to everybody, the public demo too, which reaches the lab from the loopback through its tunnel and could not be told apart anyway. Absent when the folder is not there.
- The one that starts compares it with its own. Different, “another”; none, “it does not say”. `{access}` comes from `readOnly`.
- **`{both}` is `yes` when the folder is another, or one of the two labs is read-only (S7).** Otherwise the line says only to stop the other one, and why.
- **Limit.** The same folder through a network disk, two mounts or a container may have another number; the line would then say “another”, and offer both, of the same one. The claim does not help there either. With no birth time (`0` on some disks) two folders of two machines could coincide, and the line would then only be more careful.

**One variable for the two halves (S8).** Today `PORT=4400` in `.env`, **which is what the README tells people to do**, moves the server and leaves its dashboard saving in the lab of 4317. The dashboard now works out its lab from the same `PORT`, in `vite.config.ts`:

```ts
const { PORT } = loadEnv(mode, REPO, ['PORT'])
const api = process.env.LAB_API || `http://127.0.0.1:${PORT || 4317}`
```

Vite's `loadEnv` reads the `.env` files of the folder it is given, and what the shell has wins (its documentation for 8.4). Bun does the same for the server. Tried with the root's own way of starting both, `bun run --parallel`, and a stand-in for each half:

| Where `PORT` is | Server | Dashboard |
| --- | --- | --- |
| nowhere | 4317 | 4317 |
| `.env` or `.env.local` | that one | the same |
| `.env` 4400 and the shell 4500 | 4500 | 4500 |
| only the shell | that one | the same |
| `PORT=` with nothing after it (T12) | 4317, with `\|\|` in `config.ts` too; today a free port at random | 4317 |
| `.env`, with `LAB_API` there too | `PORT` | `PORT`: `LAB_API` is not read from the file |

- `LAB_API` stays, **only in the shell**, for a dashboard on purpose on another lab (`bun run web`, a lab with another `HOST`). In the file it would be a second variable that can disagree. `.env.example` says it that way.
- A bad `PORT` is refused by the server before it starts, and `--parallel` then closes the dashboard.
- **Limit.** With `PORT` in `.env.local` **and** another in `.env.development`, Bun takes the first and Vite the second (run by the attack); and `.env.production` with `vite preview`. Nothing here uses those files.
- `scripts/mcp-config.ts` reads only `.env`, so with `PORT` in `.env.local` or in the shell it writes the wrong address for the agents (T12). It takes `PORT` from `config.ts`, as the server does; `--url` still wins.
- Test: `vite.config.test.ts`, the six rows, and that each value is `config.ts`'s own.

**The agents (P2).** The committed configurations (`.mcp.json` and seven more) say `FONTLAB_URL: http://127.0.0.1:4317`. With `PORT` alone the new dashboard is right and every agent of that checkout goes on writing in the first lab, where a `demo` exists too, so nothing fails. The line says so, and points to the README.

**The README**, “Troubleshooting” in `README.md` and «Solución de problemas» in `README.es.md`, each line naming its own. The row of `EADDRINUSE`, which nobody will see any more, becomes *The port is in use*:

- for one time, `PORT=4400 bun run dev`; in PowerShell, `$env:PORT=4400; bun run dev`;
- for good, `PORT=4400` in `.env`;
- in both cases the agents: `bun run mcp:config <harness> --write`, and a new start of the harness;
- two dashboards at most can save (5317 and 5318); a third needs its address in `FONTLAB_CORS` (P3).

**`127.0.0.1`, not `localhost` (P5)**, in `vite.config.ts`, the README, `.env.example` and the lines: the lab listens on `127.0.0.1`, and where `localhost` is `::1` first the dashboard could be talking to another program.

**How the question is asked.** `GET /api/health` written on a plain `node:net` socket, not with `fetch`:

- **Bounded:** 1 s for all of it, connection and answer; at most 64 kB read. Tried on 1.3.10: a lab, 11 ms; a silent port, 1,001 ms; one that never stops sending, cut in 10 ms.
- **Loopback only.** `HOST` when it is a loopback address; otherwise 127.0.0.1, also for `0.0.0.0`. A lab that listens only on another address of this machine is not recognised: it ends in `port.taken`, which is still true.
- **Redirects are not followed:** there is nothing to follow them. Tried: a redirect to a real lab counts as something else.
- **No proxy.** With `HTTP_PROXY` set and no `NO_PROXY`, `fetch` and `node:http` in 1.3.10 send a question for 127.0.0.1 to the proxy (run), whose answer would then be taken for the port's.
- **What makes it a lab:** status 200; a JSON object with `ok: true`, `readOnly` a boolean, `preview` and `batch` each `busy` or `idle`. `main` has answered that way since before L0, so a lab from before L0d is recognised. `folder` is not asked for: without it, or with anything but 12 figures, it is “it does not say”.
- **Nothing of the answer is shown.** The address on screen is the one this lab asked. Whoever pretends to be a lab gains one wrong line and a lab that does not start, which holding the port already gave.

**The worst wait** is 15 s: 9 for the claim and 6 for the port. They are not one limit: a lab that leaves at the last moment of the first may leave an orphan that needs the second. The dashboard meanwhile shows «Conectando» for 8 s, then «Sin servidor», and comes back by itself.

**The worker tie.** L0d assumes the item of `design-LA.md`: a worker ends in well under a second after its lab, so 6 s are plenty. If it is not there yet, L0d is still right and only less kind: on Windows an orphan has held the port for 12.9 s, over the 6, and the designer reads that another program has it, which is true, and has to start again a little later. The sentence does not change. L0d never looks for the orphan nor ends it.

**Tests of these two parts, which fail first**, in `port.test.ts` and `claim.test.ts`, with real processes and port 0 or one taken by the test:

| Test | Today |
| --- | --- |
| Something throws between the claim and `listen` (`FONTLAB_PROJECTS_DIR` with a first typeface that cannot be written), under `--watch`: the line, exit 1, and a second lab gets the claim | stays alive; the second is refused |
| The port is taken for good by a silent socket: the waiting line, `port.taken` after the limit, exit 1, claim free | a trace; under `--watch` stays |
| … and let go after 2 s: it starts | does not start |
| **A read-only start beside an ordinary lab on its folder:** `port.lab` in under 2 s, “on this same projects folder”, no “(read-only)”, and nowhere “use” | a trace |
| **An ordinary start beside a lab on another folder:** “on another projects folder”, it offers both, and names `FONTLAB_URL` | a trace |
| Beside an ordinary lab with no `folder`, or with the same one and no claim: **it does not offer both** (S7) | a trace |
| Health, with every read of the disk stopped: answers, with its `folder` | — |
| An ordinary start beside a read-only lab: “(read-only)” | a trace |
| A lab whose health has no `folder` (a stand-in with `main`'s answer): “it does not say” | a trace |
| The mark: the same by a link and by a path written otherwise; another for a copy of the folder; no part of the path in the answer | — |
| `PORT` as `abc`, `70000`, `-1`, `4317.5`, empty: `port.invalid`, exit 1, claim never taken (empty is 4317) | listens somewhere |
| A server that redirects to a lab, one that answers 200 with other JSON, one that never stops: `port.taken` at once | a trace |
| `HOST` that this machine does not have: `port.address`, no wait | “Is port … in use?” |
| `HTTP_PROXY` set to a closed port, a lab there: `port.lab` | — |

**In Windows, before the merge (P10).** It stays a condition: nothing of this ran there. The Windows job of CI has to show, by name of test:

1. a second `listen` on a taken port fails, when the first asked to share it and when it did not;
2. a port that the system keeps for itself (EACCES) ends in `port.address`, not in “in use”;
3. when the first lab is ended, with its workers, the port can be taken again within 6 s;
4. the tests above, all but the link and the redirect.

If 1 fails, `node:net` is asked before `Bun.serve` and not after. Mutations to write: no exit, no release, the wait dropped, `node:net` dropped, each condition of the shape dropped, `fetch` in place of the socket, `{folder}` fixed at each of its three values, `{both}` always yes, the check of `PORT` dropped.

**Seen**, with two `bun run dev` in real terminals:

| The second one | On `main` | L0d |
| --- | --- | --- |
| Another checkout, another port, the same folder | both run | its dashboard comes up; “waiting 9 s…”; then the refusal with the address of the first; the server ends with 1 and `bun run --parallel` closes its dashboard |
| The same port, the same folder | an `EADDRINUSE` trace, at once | the same as above: the claim is asked first |
| The same port, another folder | the same trace | `port.lab`, at once (designed, not seen yet) |
| The same checkout | Vite's own lock closes it at once | the same |

A page already open on the second dashboard finds nobody and shows the offline notice that exists. **An agent** pointed at the second lab reads the text that exists for a lab that is not reachable. Pointed at the first, as the committed configurations are, it notices nothing: hence the last sentence of `port.lab`.

**Not covered.**

- A lab from before L0d holds no claim: old and new on one folder are detected only when they want the same port.
- Two machines on one synced or network folder: the lock belongs to one machine.
- A `.lab.lock` left by another machine or user that this one may not write: it counts as a folder that cannot be locked, so it warns and goes on.

**Depends on.** L0b (`STOP_LIMIT`), L0c (`notes`).

**Test that fails first.** `claim.test.ts`, 5 tests, with real processes. Alone it cannot load (`Cannot find module './claim'`).

**Mutations.** 13, all caught. One was missed at first: a refused lab that went on ended with 1 anyway, for another reason. The test now asks that it never listened.

**What a client can notice.**

| What | Before | L0d |
| --- | --- | --- |
| One lab | — | the same; two files in the folder, ignored by Git |
| A second lab on the folder | runs, and saves are lost | does not start |
| Ctrl-C and start again during a long save | two labs for a moment | the new one waits |
| A folder that cannot be locked | — | a line in the console |
| The port is taken | a trace; under `--watch` the process stays | one line that says by whom, exit 1; up to 6 s only if nothing answers |
| Anything else fails at the start | a trace; under `--watch` the process stays | a line, the error, exit 1 |

**Texts** (console, English only by the audit's rule; the Spanish is in the table for when that changes): the lines of the claim are approved; those of the start and the port are at the top.

**Kind.** Changes what the designer sees. The behaviour is approved; **waits** for the six lines.

**Risk.** Medium: a wrong refusal leaves somebody without a lab. The lock dies with its process, so there is nothing to clean by hand. **Way back.** Revert it; the two files left are harmless.

**Patches.** `L0d-r2-tests.patch`, `L0d-r2-change.patch`, `L0d-r2-audit.patch`, in that order. Output of the tests alone and with the change: `l0d-r2-failing.txt`, `l0d-r2-passing.txt`.

**Tasks by model.**

1. Sonnet: a branch from the one before; `L0d-r2-tests.patch` and the tests of the table above, seen to fail; commit. Apply `L0d-r2-change.patch` and `L0d-r2-audit.patch`, write `port.ts`, the mark in `/api/health` and the `try`, their six rows, run `bun scripts/copy-audit/extract.ts` and the other generators of the audit, commit. Open the pull request with the table above.
2. Haiku: both `tsc`, `extract.ts --strict`, `scripts/identity.ts` against `main`, the whole suite.
3. An Opus who did not write this: review. Suggested targets: a process that inherits the lock; Windows, where a second `listen` on a taken port may behave otherwise; a folder on another file system; the first `listen` of `--watch` after a change in the source.

---

# L0e1. Say it

*Second version, on L0d, with what was collected since.*

> **Decided.** Its texts are approved, but for `proposals.alreadyApplied.toast` and `server.error.requestTooLarge`, at the top.

**Goal.** Whoever works in the lab, person or agent, is told what cannot be read or saved and why, in their language, and is not led to believe that the work is gone.

**The defect (F1, F16; findings 1, 6, 8, 12, 17, 18).** With the only project cut, the lab makes another, «Lab Sans», and says nothing. A full disk, a read-only one and a file held by another program all say the same. The refusals of the server reach the dialogs of the dashboard in English.

**It writes nothing in a document.** It only removes `*.tmp` files left by a stop.

**One place for the words.**

- **In the server**, a refusal carries a **code and its data** beside its sentence: `{ error, code, data }`. The codes are those of the notes, and `disk.refused`, `revision.unreadable` and `internal`. The sentence is for agents.
- **In the dashboard**, `lib/notes.ts` is the one map from a code to Spanish, for notes and for refusals. `ApiError` asks it, so its `message` is already the Spanish one: the dialogs to create, make an italic, begin from a piece and restore, the pieces, the agents and the rest show it with **no change in any of them**. A code it does not know, or none, keeps the server's words. PR 9 has one file to move.
- **Offline with a reason.** When the lab answers and says why it cannot be used, the banner says that in place of «Sin servidor en :4317».

**What it does.**

| Part | Change |
| --- | --- |
| Disk (finding 12) | EBUSY (or a refusal on Windows), no permission, read-only disk, full disk or quota: 503, each with its sentence. Only for paths of the projects folder: a program that cannot start is not explained as one |
| Unreadable document | 500 (503 if held) with which and why. Conflict markers of Git are their own reason, `conflict`: said, never touched (finding 6) |
| Damaged revision | 422 with the sentence, the patch carried from L0a |
| Notes | Also `last`: the newest whole save in the history, with its date and message, and whether a newer one cannot be read (finding 17). Looked for once. The file is on screen |
| Start (finding 1) | «Lab Sans» only when no folder with a valid id exists, readable or not |
| `sweep.ts` | `*.xxxxxxxx.tmp` older than a minute, in the projects, the trash and the commissions |
| Dashboard | A toast, once for each; the notes stay in the menu of typefaces, which asks again each time it opens. With no typeface to open, the page says «No se puede abrir ninguna tipografía» and the notes, and the gallery of starting points does not cover them |
| `list_projects` | One line for each thing that cannot be read |

**Finding 8: the test that expects 500 for EBUSY.** It is `main`'s, from #38 (commit 0b3a984): “In the files route, only a missing file or a folder is a 404. Any other read error is an error.” The point was that a failed read must not look like a 404 or an empty 200; 500 was what any error gave. Now EBUSY has an answer of its own, so the expectation changes **from 500 to 503**: still an error, and one that says that trying again can help. This is the only expectation of `main` that changes. The description of the pull request must say it.

Two of this series change too: L0a's test that pins the old answer for a damaged revision, on purpose, becomes the 422; and the reader of notes in `traces.test.ts` leaves out `last`, which has its own test.

**Collected since.** Where each one goes:

| What | Where | How, and the test that fails first |
| --- | --- | --- |
| The 422 sentence of a damaged revision | here, in the patch | Approved (`history.saveDamaged.error`). L0a's test that pins the old answer is the one that fails |
| #40's two 503 sentences, in Spanish only in the audit | here, in `L0e1-with-L3a.patch` | They get their codes and `lib/notes.ts` the approved Spanish. Test: a restore refused with `trash.unreadable` says it in Spanish in its toast. The code decides, never the English |
| The reason in the notice of the lost connection | here, in the patch | Approved (`app.offline.reason`). That the notice does not come and go is L0e1b |
| Review note 7: accepting after going back does nothing and says «accepted» | here, **new** | On accepting, `proposal.appliedRev` lower than the `rev` of the project (or of the piece) in the same answer means it was applied before: the toast, and no undo step. `actions.ts` and `lib/lettering.ts`; the server already sends both. Tests: `appliedRev` 1 with `rev` 2, the toast and an unchanged `past`; `appliedRev` equal to `rev`, as today. The same for a piece, in place of «Propuesta de lettering aceptada.» |
| `POST /api/encargos/:species` over 1 kB answers 500 | here, **new** | `bodyLimit` without `onError` throws an error that is not `HttpError`. An `onError` as its neighbour in `lettering/routes.ts` has: 400. Not with its sentence: the audit has decided that one speaks of a piece and of 256 KB. A new one, `server.error.requestTooLarge`, at the top. Test: 1,100 bytes, 400 |
| A list given up after 8 s; a read on focus; the limits of 15 s | **L0e1b** | Another risk: when the dashboard asks and when it stops waiting. This one only says things |

**Depends on.** #40, L0c; L0d for `folder.unclaimed` and shared lines.

**Test that fails first.** `L0e1-r2-tests.patch` alone: two tests of `documents.test.ts`, the one of `server.test.ts` and the new one of the MCP server fail on their own assertions; `refusals.test.ts` (5) and `lib/notes.test.ts` (7) cannot load without `sweep.ts` and `notes.ts`.

**Mutations.** 34, all caught. Three were missed at first and got a test.

**Seen in Chrome**, on temporary folders: a damaged project, one with conflict markers and an empty folder beside a sound one (toast and menu); the same with none sound (the page). The first look showed the gallery opened over the notices, which no test had: fixed, with a test. With #40 merged: the projects folder made unreadable (the banner), and back.

**What a client can notice.**

| What | Before | L0e1 |
| --- | --- | --- |
| *In normal use* | nothing | nothing |
| *A person, when something fails* | | |
| A project that cannot be read | missing from the list, silently | a notice, and it stays in the menu |
| None can be read | «Lab Sans», new | the page that says so. Nothing is created |
| A save that the disk refuses | «El laboratorio falló al guardar.» | why, and «Tus cambios siguen aquí.» |
| Dialogs, for the refusals with a code | English | Spanish |
| Accepting a proposal that was already applied | «accepted», and nothing changes | the notice that says so |
| *An agent* | | |
| `list_projects` | the list | the same, and a line for each thing it cannot read |
| Errors of the tools | “Internal server error” | which file and why |
| *HTTP* | | |
| EBUSY, EPERM, EACCES, EROFS, ENOSPC, EDQUOT | 500 | 503 |
| A damaged revision | 500; 200 with `{}` or 400 when what is left still parses | 422 |
| Errors of these kinds | `{ error }` | `{ error, code, data }` |
| `POST /api/encargos/:species` over 1 kB | 500 | 400 |

**Limits.** The dashboard asks for the notes when it opens, when it comes back, when the events come back and when the menu opens; a file that goes bad meanwhile is not announced. Refusals with no code stay as they are; each can take one when somebody touches it.

**Kind.** Changes what the designer and an agent see. Approved, but for the notice and the refusal at the top.

**Risk.** Low for the documents. The one deletion, the sweep, asks for the exact name that `writeWhole` makes and an age of a minute. **Way back.** Revert it alone.

**Patches.** `L0e1-r2-tests.patch`, `L0e1-r2-change.patch`, `L0e1-r2-audit.patch`, in that order. Output of the tests alone and with the change: `l0e1-r2-failing.txt`, `l0e1-r2-passing.txt`. `L0e1-with-L3a.patch`: the merge with #40.

**Tasks by model.**

1. Sonnet: a branch from the one before; apply `L0e1-r2-tests.patch`, run it, see it fail as in `l0e1-r2-failing.txt`; commit. Apply `L0e1-r2-change.patch` and `L0e1-r2-audit.patch`, run `bun scripts/copy-audit/extract.ts` and the other generators of the audit, commit. Open the pull request with the table above.
2. Haiku: both `tsc`, `extract.ts --strict`, `scripts/identity.ts` against `main`, the whole suite.
3. An Opus who did not write this: review. Suggested targets: a refusal that names the wrong cause; data of a path in the answer of the public demo; the sweep.

# L0e1b. Ask again

*Fourth revision. No patch. On L0e1, with L0f's mark.*

**Goal.** The dashboard never shows an old list as if it were today's, never calls a lab lost that is only busy nor alive one that is lost, and never cuts, doubts or hides its own save.

**The defects.**

1. **The list alone fails for 8 s** (L3a's last review, seen in the browser). `syncProjects` gives up without a word. A healthy typeface stays marked «no está en el laboratorio», with «En vivo» below, until some event comes; 40 s and a focus later it was still so.
2. **A request that hangs is cut at 15 s** (`api.ts`), past the 8 s of `GRACE_MS`, so it gets no second try; the connection may be called lost some 23 s after the first failure.
3. **The same 15 s cut a save.** The lab may have finished it. And on a save sent again after a dropped connection the answer is 409, because the first one landed: the designer is asked to choose between two versions of the same work (read: `saveNow` does not compare; `resume` does, but only with what is on screen now). If the read that follows a 409 fails, it is «Conflicto de revisión» with nothing to choose, at every save (R4).
4. **A folder that cannot be read makes the notice come and go** about every 9 s: `/api/health` answers, `boot` begins again, 8 s of «Conectando», and lost again (#40's description).
5. **A request that waits its turn in the browser looks like a lab that does not answer** (R1, run by the attack in Chromium). A browser opens six connections for each server, for all its tabs, and the wait counts. With six requests of 8 s in one tab, another tab's list is cut at 5 s though the lab answers in 2 ms. It would be the result of the first version of this section.

**Two questions, kept apart.** *Is the lab alive?* and *has this request been answered?* Today a clock on the request answers both.

## Is the lab alive?

`lib/alive.ts`, the one place that decides it, with **one clock for “lost”**: how long since the lab was last heard.

**Heard** is any answer, whatever its status, and anything on the line of events, pings included. It is noted **when it arrives**, not by a timer: a tab slowed down in the background is then up to date. The ping goes from every 15 s to every 5 s (`app.ts`), and the first message of the line says so (`hello`, with `every`).

| Since the lab was last heard | What is done |
| --- | --- |
| a request **refused** by the network, at any time | lost, as today |
| under 12 s | alive. A request that timed out is made again, without a notice |
| **12 s** | health is asked. The line, silent for as long, is opened again (below) |
| something is heard within 3 s more | alive |
| nothing | **lost** |

- **How long it takes to notice:** a lab that is stopped, at once. A lab that goes silent, 15 s, with something in flight or with nothing. A lab that is only busy, never.
- **Time asleep is not silence.** The clock ticks once a second. If a tick comes more than 3 s late, the machine slept or the tab was stopped: the count for “lost” begins again, and health is asked. A hidden tab, whose ticks come once a minute, is then never “lost”: harmless.
- **Without pings** (the public demo by its tunnel, or a proxy that holds them back) the lab is lost after two timeouts in a row. **Saves go on as in the other cases**: only the public demo saves nothing; a lab behind such a proxy does.
- **What is left:** the lab silent on the line *and* six requests of more than 15 s holding every connection of the browser: a live lab is called lost until one of them ends. The work is in the browser meanwhile.

## One line of events for all the tabs (T6, T9)

A browser opens six connections for each server, for all its tabs. **Run by the attack in Chromium:** with six tabs each on a line of its own, health times out and no save goes out, while the pings make the lab look alive.

**`main` shares the line already** (read, `connectEvents`): the tab that holds a lock (Web Locks) has the only one and passes on what it hears (BroadcastChannel); when it closes or crashes, the browser gives the lock to the next. So six tabs do not hang it today, and **no pull request of its own is needed before L0e1b**. Two gaps are left in it, both closed here: a holder that is asleep keeps the lock and nobody hears; and a browser without locks gives each tab its line.

- **A follower never opens a line.** That is the rule that the previous revision broke.
- **The line has a limit of its own (T9): 12 s without anything *on the line*, whatever else answers.** The previews answer all the time while the designer works, and would hide a dead line for hours, with «En vivo» on screen. It takes the place of `SILENCE`, in the holder; it opens the line again, **closing the old one first**, and never says “lost”. A late tick does not start this count again: the holder looks at when the last message came. A lab whose `hello` has no `every` pings every 15 s: 35 s, as today. After two lines in a row with nothing on them, 35 s too.
- **The holder passes on the pings** as it does the events, so that followers have “heard”, and says when the line opens and closes.

| The holder | Who takes over |
| --- | --- |
| closes or crashes | the browser frees the lock; the next in its queue opens the line, as today |
| is asleep or stuck: 12 s with nothing from it by the channel | one follower, the one that gets a second lock, `… takeover`, asked with `ifAvailable`. It asks the holder by the channel to open the line again and waits 3 s. An answer: nothing more. None: it takes the first lock with `steal`, opens the line, and lets go of the second. The rest stay in the queue |
| wakes after that | its lock is gone, which its request says as an `AbortError`: it closes its line at once and asks for the lock again, as a follower |

- While a holder that lost its lock sleeps, its old line may stay open: two connections of six, for that time.
- For the builder: `steal` and `ifAvailable` do not go with `signal` in the same request, and a follower that steals has a request of its own in the queue, which it withdraws first. Taking over from a tab that is asleep has not been run in a browser: it is the first thing to try.
- Every take-over is an `onState(true)`, as today: each tab asks for what it missed.
- **Without Web Locks or BroadcastChannel.** The browser gives locks only to a secure page: `https`, `localhost` and `127.0.0.1` have them; the dashboard opened by `http` at the address of another machine does not. There, a tab has a line **only while it is in view**: hidden, it closes it; in view again, it opens it and asks for what it missed. So there is one for each window in view, and not for each tab. That is not proof against six windows in view; said, and left.

## Reads

A `GET` is given up after **5 s without the headers** of an answer; once they are here, the body has the 15 s of today. Not 5 s for all of it: a large typeface over a slow tunnel takes longer and would never open. Why 5: the lab waits 150 ms for a file that another program holds, and lists 47 typefaces in under 5 ms (run by the attack), so 5 s leave ample room for a cold disk; what may be slow is the queue, and that is asked of the events. Every read that fails keeps what there was on screen: also the proposals of the pieces, two places in `lettering.ts` that today become an empty list.

## Saves

| | Rule |
| --- | --- |
| How long | `PUT` of a typeface or a piece: **60 s**, and nothing cuts it but a lab that is lost. Every other write keeps its 15 s, or its own, and is not sent again |
| **After 5 s** without an answer (R2) | `alive.ts` is asked. **Alive:** `app.save.slow.status` in place of «Guardando…», until the answer. **Lost** (15 s): «Sin servidor», as today, with the copy in this browser; the request goes on by itself |
| Who waits for it | `settle`, `applyRemote`, Ctrl+S and the next save wait for **an answer or the lab lost, whichever is first**, not for the request. While the lab is alive and the save hangs, opening another typeface can wait those 60 s, and it is said. It can be opened after some 15 s at most with a dead line, with the work in a snapshot, and not after 60 (or 255 with a piece) |
| Pieces | The four tries become one of 60 s, then the question below. A new try only once the lab says that the first did not land |
| **What was sent is kept** until the lab's answer about it is known. The last two, if a second one had to be sent | |

**A save with no known answer** has one way to be settled, `settleSent`, for typefaces and pieces: read what the lab has, and compare it with what was sent.

| It comes from | What the lab has | Then |
| --- | --- | --- |
| a 409; 60 s without an answer; a lost lab that is back | equal to what was sent | It is that save: its revision is adopted, and what was edited since is still to be saved. No conflict is shown |
| | the **mark** it was made on (L0f) | It did not land: it is sent again. The number alone is not enough: with other content it is another document, and `meet` decides |
| | something else, and `history/<the next revision>` equals what was sent (R5) | It landed, and somebody saved **on top**, whether with ours inside or not («Conservar lo mío» in another window, a return to an earlier revision). It is what would have happened had the answer arrived, and ours is in the history: it is taken as an ordinary change from outside, or, if something was edited since, shown as the conflict of today with who saved |
| | something else | `meet`: a conflict |
| | **cannot be read** (R4) | Still not answered. It is asked again while the lab is alive, every 5 s, with the notice of a save that failed («El laboratorio falló al guardar. Tus cambios siguen aquí.») and its «Reintentar», which asks at once. Nothing is sent and nothing is chosen until it is known |

A first request given up may still land after the second: the second gets a 409, and what is there equals one of the two that were sent. That is why two are kept. The comparison is of what was sent with what is stored, both without revision and date and **before `sanitize`**, which on one side only could make two equal documents differ. The lab stores a typeface as it comes. A piece is stored with its defaults filled in, so there it is `sameContent`, which fills both. The attack ran it on seven sample projects.

What was sent is kept in memory only. After a reload the pending copy becomes a snapshot that is offered, even if it had landed: nothing is lost, and there may be one offer too many.

## The old list (R3)

One rule: **the list is old while the last list asked for that gave up is newer than the last one taken.** In the numbers #40 already gives each request (`listTurn`): `listOld = gaveUp > listApplied`. An older list that arrives late is taken, since it is better than the one there was, and does not clear it; only a later one does. There is no other rule.

- While it is old: the menu of typefaces shows `projects.list.outdated.status`, and a piece whose typeface is not in the list shows `lettering.typefaceUnknown.status`; both with «Reintentar». No toast: it is a state, not an event. «En vivo» stays: it speaks of the events, which do arrive.
- **Who asks, and how many times.** An event, and «Reintentar»: `syncProjects` as it is in #40, through `retrying`: up to **7 reads in 8 s** when each fails at once (run by the attack). The focus of the window, when online and old, and the quiet timer below: **one read**, without `retrying`. Never two at once: whoever asks while one is under way waits for that one.
- **«Reintentar» shows that it is working**: off, and marked busy, until the list comes or those 8 s are over. No new word.
- **Lost with a reason.** While the lab gives a reason (`offlineWhy`), the quiet timer asks for the list once every 2.5 s, and `boot` begins only when it is read. The notice stays still. This is what a projects folder that is gone looks like (L0a4): one still notice, with its sentence.
- **When it is back, what was pending is saved once (S12).** Today the notice stays until the next edit or «Reintentar», for hours if the designer has stopped typing. The first list read after one that failed sends what is pending, of the typeface and of the piece, through `meet` and `saveNow`: once, not at each list. If that save fails, it waits for the next list that comes after a failure, as before.

## Tests that fail first

With a false `fetch`, `EventSource` and clock, in `alive.test.ts` (new), `safety.test.ts` and `lib/lettering.test.ts`:

- **six connections busy (R10):** every request unanswered for 30 s and pings every 5 s: never lost, no notice, and all done when they are answered. The same in a tab that does not hold the line of events. And once in Chromium, by hand, before the merge;
- no answer and no ping: lost at 15 s, with a read, with a save, with a piece **and with nothing in flight**. A request refused: at once;
- **only the line dies, with six slow requests (S9):** opened again at 12 s, never lost;
- **six tabs, the line dead (T6):** at every moment one line, and a save goes through. In Chromium, by hand, before the merge;
- **previews that answer every second and a dead line (T9):** opened again at 12 s, the lab never lost. The same with late ticks;
- the holder asleep: one follower takes over, and only one; it wakes: its line is closed and there is one. The holder closed: the next. The holder that answers the question: nobody takes over;
- without locks: hidden, no line; in view, one, and what was missed is asked for;
- **the clock jumps 40 s** with a request in flight: not lost; then silence: lost 15 s after waking;
- a line that opens and never brings a ping, with health answering for two minutes: never lost, and a save that takes 20 s goes through;
- **the folder is gone for 30 s with unsaved work and nobody typing (S12):** back, one save of the typeface and one of the piece;
- a save with no answer, and the lab with the same number and other content: a conflict, nothing sent;
- a `PUT` answered after 20 s: one request; the slow status from 5 s until then; saved, never offline. One never answered with pings: after 60 s the lab is asked, and it is sent again only if it did not land;
- **another typeface opened, and an agent's event, during a save that hangs (R10):** with the lab alive, both wait with the slow status on screen; with it lost, the snapshot is kept and the other typeface opens before 16 s;
- a `PUT` that lands and whose answer is lost: no conflict, with and without edits meanwhile, for a typeface and for a piece; somebody else saved in between: a conflict; somebody saved on top of ours: none without edits, one with;
- a first request that lands after the second was sent: no conflict;
- **a 409 whose read fails (R10)**, twice, and then works: nothing sent meanwhile, the notice, and adopted;
- the list answers 503 for 11 s: 7 reads at most in the first 8 s, `listOld`, the sentence; focus: one read more; focus again once it is in: none;
- `listOld` with the four orders of two requests, the newer failing or not, the older arriving before or after;
- the folder unreadable for 30 s: the state does not change once lost, one read each 2.5 s, and back within 3 s;
- the list of proposals of a piece fails: what there was stays.

**Mutations to write:** the 12 s dropped, the 3 s dropped, and the events left out of what is heard; the limit of the line fed by other answers; a follower that opens a line; `steal` without the second lock; the old line left open; the late tick ignored; the pending work sent at every list; the ping back at 15 s; the pings not passed on; each row of `settleSent`; only one kept of what was sent; `listOld` cleared by any list; `retrying` on focus.

**What a client can notice.** In normal use, nothing: a ping of a few bytes more, no request more. When something is slow, that it is said. When the line dies, the notice in 15 s.

**Kind.** Changes what the designer sees: **waits** for its three sentences.

**Risk.** Medium: it decides when the dashboard believes the lab is gone. If the server's own loop is stopped for 15 s, it is called lost, and comes back by itself. **Not run:** nothing here but what is named; above all, not in Safari or Firefox, nor through the development proxy with a request held. **Way back.** Revert it alone; nothing on the disk.

**Tasks by model.** 1. Sonnet: the tests, seen to fail; then the change, in five commits: the line and who holds it; alive and the ping; reads and the old list; `settleSent`; the slow save and who waits for it. 2. Haiku: both `tsc`, `extract.ts --strict`, `identity.ts`, all of `apps/web`. 3. Opus, not the author: review in a browser, with the network held, six connections busy, and six tabs.

# L0e2. Repair

> **Decided.** Repair happens without asking, and only of what does not parse. Its texts are still to be written and approved.

Not written. It waits until the trash's rules (L3b) are agreed, so that `mend` is written once. The rules it will follow are settled: `checkProject` is the one predicate, with three answers (`damaged`, whole, and `invalid`, which is never repaired); `held` decides nothing; the new file is written first, then the old one is put aside, then the rename; a recovery is a save of its own, number highest + 1, with its own snapshot and line, so that an open window gets a conflict instead of losing its work; conflict markers and a document written less than a minute ago are not damage; "missing" is repaired only when the history holds a single save. The notes of L0e1 are where it will say what it did. The first version stays in `L0e-final.patch`, on 8f507c2, as material only.

---

# What changes in L1, L2, L3 and LA

**With L0a as it is now.** The conflicts with `4ab9a81` are in “Before building 9 to 12”, at the top. Two things to decide in that rebase: `isEntry` now asks only for a number, so `newestSave` must ask by itself for the date and the message; and a held document is waited for 150 ms before its note, in the list too (an earlier version said 2.5 s, which is only for writes, and from L0a4 on for the reads of whoever is about to write).

Tried with a three-way merge of the whole of L0 (up to L0e1) and each branch. The generated files of the audit always conflict: run the extractor again.

| Branch | Conflicts in code | What to keep |
| --- | --- | --- |
| `l1a-piece-undo`, `c9b2110` (#37) | none | |
| `l1b-piece-copy`, `6d23ee5` | `persistence.ts`, the imports | both lines |
| `l3a-trash-holds-ids`, `8426e3c` (#40) | five files and `decisions/server.json` | below |
| `la0-no-resend`, `eb06912` | none | |
| LA0 to LAd, their r2 patches on `c9b2110` | `app.ts`, the request log; `lab.ts`, an import and the type `Lab`; `decisions/server.json` | both: the header `X-Lab-Run` and L0c's 409; `calls` beside `notes` and `leave` |

**With #40.** `L0e1-with-L3a.patch` is the merge, tried: types and `--strict` clean, its tests and these pass. After `git merge`, take L0's side of the ten files it touches, apply it, and remove `apps/server/src/names.ts`.

- **One reader of folders.** `namesIn(folder, refusal)` becomes `documents.names(folder, refusal)`: the same rule (only ENOENT is empty) and #40's two sentences for agents, unchanged; it adds the code and the note, and says it once in the console instead of at each reader.
- **One rule for the first typeface.** #40's `firstTypeface().catch(…)` is already L0e1's, to the letter; what it asks is L0e1's `vacant()` in place of an empty list. #40 covers a folder that cannot be read; L0e1 adds the typeface that cannot.
- **One wording.** The Spanish of the two folder sentences is the one already settled in #40's decisions.
- **Its health timer** (`af5d11f`: «reconectado» only once it is) and the banner's reason go together.
- Two of its tests list the projects folder after a real start and now also find `.lab.lock`: they leave the claim's files out. One of L0c's expected an empty list from an unreadable folder; it is the 503.
- Before L0e1, L0c and L0d alone also conflict with #40 in `store.ts` and `trash.ts`. If #40 goes in between them, the same choices apply.

To state in the others:

- **L1**: each write over the browser's own store goes after what it replaces has been read; `dropCopies` and `meet` are L0a4's and L0f's.
- **LA**: when the designer rejects a proposal because the lab could not tell whether it was applied, the agent should be sent that reason, or it proposes the same again (S10).
- **L2a** ends with `kill()`, so it is counted as a restart with no line added.
- **L2b** should call its `settle` after the claim of L0d, and add its unfinished swaps to `lab.notes()` as `{ code: 'release.unfinished', data: { project } }`, with its sentence in `lib/notes.ts`.
- **L3b**: `mend` and `lastSave` are L0e2's too; `newestSave` in `history.ts` already gives the newest whole save. Its refusals should carry a code.
- **LA** reads `/api/health` every 5 s and takes `status < 500` as life. It answers 200 with any number of notes, in some 0.02 ms for 20.

# Texts approved

*Approved by the owner as they are here. The new ones are at the top of this file, not here.*

**L0d**, in the terminal:

| Id | Where | Spanish | English |
| --- | --- | --- | --- |
| `server.log.folderWaiting` | Console (English only today) | [font-lab] otro laboratorio está usando esta carpeta de proyectos: se esperan {seconds} s por si se está parando | [font-lab] another lab is using this projects folder: waiting {seconds} s in case it is stopping |
| `server.log.folderTaken.where` | Console (English only today) | : {url} (proceso {pid}) | : {url} (process {pid}) |
| `server.log.folderTaken` | Console (English only today) | [font-lab] otro laboratorio ya está usando esta carpeta de proyectos{where}. Usa ese, o páralo y vuelve a arrancar. Dos a la vez se pisarían los cambios. | [font-lab] another lab is already using this projects folder{where}. Use that one, or stop it and start again. Two at once would save over each other. |
| `server.log.folderUnclaimed` | Console (English only today) | [font-lab] no se puede saber si otro laboratorio usa esta carpeta de proyectos ({reason}): no arranques un segundo | [font-lab] cannot tell whether another lab is using this projects folder ({reason}): do not start a second one |

**L0e1, on screen.** `{document}` is one of the short names in the table; `{lastSave}` and `{newer}` appear only when there is something to say.

| Id | Where | Spanish | English |
| --- | --- | --- | --- |
| `app.offline.reason` | Offline banner | {reason} Mientras tanto trabajas con el motor local, y los cambios se guardan en este navegador. | {reason} Meanwhile you work with the local engine, and changes are kept in this browser. |
| `projects.empty.unreadable.title` | Page with no typeface | No se puede abrir ninguna tipografía | No typeface can be opened |
| `notices.document.commissions` | Menu of typefaces, empty page, toast, refusals | las letras pedidas | the commissioned letters |
| `notices.document.typeface` | Menu of typefaces, empty page, toast, refusals | «{family}»{where} | “{family}”{where} |
| `notices.document.inTrash` | Menu of typefaces, empty page, toast, refusals | (en la papelera) | (in the Trash) |
| `notices.document.proposals` | Menu of typefaces, empty page, toast, refusals | las propuestas de {name} | the proposals of {name} |
| `notices.document.pair` | Menu of typefaces, empty page, toast, refusals | la pareja de {name} | the pair of {name} |
| `notices.document.piece` | Menu of typefaces, empty page, toast, refusals | la pieza «{piece}» de {name} | the piece “{piece}” of {name} |
| `notices.document.typefaceFull` | Menu of typefaces, empty page, toast, refusals | la tipografía {name} | the typeface {name} |
| `notices.document.lastSave` | Menu of typefaces, empty page, toast, refusals | Lo último en su historial es la revisión {revision}, del {when, dateTime}: «{message}».{newer} | The last save in its history is revision {revision}, from {when, dateTime}: “{message}”.{newer} |
| `notices.document.newerUnreadable` | Menu of typefaces, empty page, toast, refusals | Lo posterior no se pudo leer. | What came later could not be read. |
| `notices.document.damaged` | Menu of typefaces, empty page, toast, refusals | No se puede leer el archivo de {document}: está dañado.{lastSave} No se ha tocado nada. | The file of {document} can’t be read: it is damaged.{lastSave} Nothing has been touched. |
| `notices.document.conflict` | Menu of typefaces, empty page, toast, refusals | No se puede leer el archivo de {document}: tiene las marcas de una fusión de Git sin terminar. Elige una de las dos versiones y vuelve a abrirlo. No se ha tocado nada. | The file of {document} can’t be read: it has the marks of an unfinished Git merge. Choose one of the two versions and open it again. Nothing has been touched. |
| `notices.document.invalid` | Menu of typefaces, empty page, toast, refusals | Este laboratorio no entiende el archivo de {document}. Puede venir de un laboratorio más nuevo.{lastSave} No se ha tocado nada. | This lab does not understand the file of {document}. It may come from a newer lab.{lastSave} Nothing has been touched. |
| `notices.document.held` | Menu of typefaces, empty page, toast, refusals | Otro programa tiene abierto el archivo de {document}. Ciérralo y vuelve a intentarlo. | Another program has the file of {document} open. Close it and try again. |
| `notices.document.denied` | Menu of typefaces, empty page, toast, refusals | El laboratorio no tiene permiso para leer el archivo de {document}. Comprueba los permisos de la carpeta de proyectos. | The lab has no permission to read the file of {document}. Check the permissions of the projects folder. |
| `notices.document.failed` | Menu of typefaces, empty page, toast, refusals | No se puede abrir el archivo de {document}. Los detalles están en el registro del servidor. | The file of {document} can’t be opened. The details are in the server’s log. |
| `server.error.trash.unreadable` | Dialogs, banners | No se puede leer la papelera, así que no se puede crear ni restaurar ninguna tipografía sin poner en riesgo alguna de las que contiene. Comprueba que el servidor pueda leer la carpeta _papelera, dentro de la carpeta de proyectos, y vuelve a intentarlo. | The Trash can’t be read, so no typeface can be created or restored without risking one that is in it. Check that the server may read the _papelera folder in the projects folder, then try again. |
| `server.error.projects.unreadable` | Dialogs, banners | No se puede leer la carpeta de proyectos, así que no se puede listar ni crear ninguna tipografía sin poner en riesgo alguna de las que contiene. Comprueba que el servidor pueda leer esa carpeta y vuelve a intentarlo. | The projects folder can’t be read, so no typeface can be listed or created without risking one that is in it. Check that the server may read that folder, then try again. |
| `server.error.disk.held` | Dialogs, banners | Otro programa tiene abierto un archivo del laboratorio y no se pudo terminar. Ciérralo y vuelve a intentarlo. | Another program has a file of the lab open, so this could not be finished. Close it and try again. |
| `server.error.disk.denied` | Dialogs, banners | El laboratorio no tiene permiso para leer o escribir en su carpeta de proyectos y no se pudo terminar. Comprueba los permisos de esa carpeta y vuelve a intentarlo. | The lab has no permission to read or write in its projects folder, so this could not be finished. Check the permissions of that folder and try again. |
| `server.error.disk.readOnly` | Dialogs, banners | El disco de la carpeta de proyectos es de solo lectura: no se puede guardar nada en él. | The disk of the projects folder is read-only: nothing can be saved in it. |
| `server.error.disk.full` | Dialogs, banners | No queda sitio en el disco y no se pudo terminar. Libera espacio y vuelve a intentarlo. | There is no space left on the disk, so this could not be finished. Free some space and try again. |
| `notices.folder.noDocument` | Menu of typefaces, empty page, toast, refusals | La carpeta de {document} no tiene el archivo de la tipografía.{lastSave} No la borres: su historial sigue ahí. | The folder of {document} does not have the file of the typeface.{lastSave} Don’t delete it: its history is still there. |
| `notices.folder.unfinished` | Menu of typefaces, empty page, toast, refusals | La carpeta de {document} se quedó a medias al crearse y está vacía. Ocupa ese nombre: puedes borrarla. | The folder of {document} was left unfinished when it was created, and it is empty. It takes up that name: you can delete it. |
| `notices.folder.unclaimed` | Menu of typefaces, empty page, toast, refusals | No se puede saber si otro laboratorio usa esta misma carpeta de proyectos. No abras un segundo: los dos se pisarían los cambios. | The lab can’t tell whether another lab is using this same projects folder. Don’t open a second one: each would overwrite the changes of the other. |
| `history.saveDamaged.error` | Opening or restoring a revision | La revisión {revision} de «{name}» no se puede leer: su archivo está dañado. | Revision {revision} of “{name}” can’t be read: its file is damaged. |
| `server.error.internal` | Dialogs, banners | Algo falló en el laboratorio. Inténtalo de nuevo; los detalles están en el registro del servidor. | Something failed in the lab. Try again; the details are in the server’s log. |
| `notices.document.file` | Menu of typefaces, empty page, toast, refusals | {notice} Archivo: {path}. | {notice} File: {path}. |
| `notices.several.toast` | Toast | {count, plural, one {Hay # aviso} other {Hay # avisos}} sobre tus archivos, en el menú de tipografías. | {count, plural, one {There is # notice} other {There are # notices}} about your files, in the menu of typefaces. |
| `app.unsaved.reason.refused` | Banner of an unsaved change | {reason} Tus cambios siguen aquí. | {reason} Your changes are still here. |

**L0e1, for agents** (they read the English; the Spanish is in the table of the audit).

| Id | Where | Spanish | English |
| --- | --- | --- | --- |
| `server.error.disk.held` | Agents, over HTTP | Otro programa tiene abierto un archivo del laboratorio y no se pudo terminar. Ciérralo y vuelve a intentarlo. | Another program has a file of the lab open, so this could not be finished. Close it and try again. |
| `server.error.disk.denied` | Agents, over HTTP | El laboratorio no tiene permiso para leer o escribir en su carpeta de proyectos y no se pudo terminar. Comprueba los permisos de esa carpeta y vuelve a intentarlo. | The lab has no permission to read or write in its projects folder, so this could not be finished. Check the permissions of that folder and try again. |
| `server.error.disk.readOnly` | Agents, over HTTP | El disco de la carpeta de proyectos es de solo lectura: no se puede guardar nada en él. | The disk of the projects folder is read-only: nothing can be saved in it. |
| `server.error.disk.full` | Agents, over HTTP | No queda sitio en el disco y no se pudo terminar. Libera espacio y vuelve a intentarlo. | There is no space left on the disk, so this could not be finished. Free some space and try again. |
| `history.saveDamaged.error` | Agents, over HTTP | La revisión {revision} de «{name}» no se puede leer: su archivo está dañado. | Revision {revision} of “{name}” can’t be read: its file is damaged. |
| `server.error.document.reason.damaged` | Agents, over HTTP | está dañado | it is damaged |
| `server.error.document.reason.conflict` | Agents, over HTTP | una fusión de Git dejó en él las dos versiones y alguien tiene que elegir | a Git merge left both of its versions in it, and somebody has to choose |
| `server.error.document.reason.invalid` | Agents, over HTTP | contiene algo que este laboratorio no entiende, quizá de uno más nuevo | it holds something that this lab does not understand, perhaps from a newer one |
| `server.error.document.reason.held` | Agents, over HTTP | otro programa lo tiene abierto | another program has it open |
| `server.error.document.reason.denied` | Agents, over HTTP | el laboratorio no tiene permiso para leerlo | the lab has no permission to read it |
| `server.error.document.reason.failed` | Agents, over HTTP | el disco no deja leerlo | the disk does not let it be read |
| `server.error.document.unreadable` | Agents, over HTTP | No se puede leer {path}: {reason}. No se cambió nada. | {path} cannot be read: {reason}. Nothing was changed. |
| `mcp.tool.listProjects.result.unreadable` | Agents, `list_projects` | No se puede leer: {what} ({reason}). Díselo al diseñador; nunca escribas ni borres el archivo tú. | Cannot be read: {what} ({reason}). Tell the designer; never write or delete the file yourself. |
| `mcp.tool.listProjects.result.projectsFolder` | Agents, `list_projects` | la carpeta de proyectos | the projects folder |

L0b has two lines in the terminal, in English, for a save that takes long: `[font-lab] finishing the saves under way before stopping, for {limit} s at most: another Ctrl-C does not hurry it` and `[font-lab] stopped with a save under way: it did not end in time`.

# Open questions

| Question | Recommendation |
| --- | --- |
| How long does a notice last? | While it is true. L0e1's notices are about what is so now. A repair (L0e2) will be a save in the history, which lasts |
| A folder that cannot be locked: refuse or warn? | Warn, go on, and say it in the dashboard too, as built |
| The file that L0e2 puts aside (`.unreadable`), and Git | Do not ignore it: it may hold work. Its path goes on screen |
| A button to delete a typeface that cannot be read? | In L3b, which has the row for it |

# Test files run

On the last tree of each, on the old base (`bbf5e4f`), Bun 1.3.10. **The whole suite was not run.** L0f, L0g, L0a4, L0a5, L0e1b and the port of L0d have no code, so nothing of theirs was run but the trials named in their text: for the third revision, the attack's `ghost.test.ts` and a save over another document on `main`, the cost of the mark, `Bun.write` with `createPath: false`, `PORT` in the two halves, and the loop fixture. Linux only.

With the repository's own runner (`scripts/test.ts`, one process for each file), two at a time:

| On | Files | Result |
| --- | --- | --- |
| L0b | `documents`, `limits`, `logging`, `server`, `stop`, `trash` | 92 pass, 1 skip, 0 fail |
| L0c | `documents`, `limits`, `logging`, `server`, `stop`, `traces`, `trash` | 102 pass, 1 skip, 0 fail |
| L0d | `claim`, `documents`, `limits`, `logging`, `server`, `stop`, `traces`, `trash` | 107 pass, 1 skip, 0 fail |
| L0e1 | all of `apps/web` (18 files) and `apps/mcp`; server: `agent-chat`, `agent`, `claim`, `disk`, `documents`, `drawing`, `history`, `italic`, `lettering/lettering`, `limits`, `logging`, `off-thread`, `proposals`, `refusals`, `server`, `stop`, `traces`, `trash` | 401 pass, 1 skip, 0 fail |
| L0e1 with #40 | all of `apps/web` and `apps/mcp`; server: `trash`, `traces`, `refusals`, `claim`, `italic` | 284 pass, 0 fail |

The skip is the test of a document its owner has locked, which root cannot run.

Beyond the tests, on the L0e1 tree: `kill -9` in 60 runs of saves of 475 kB, no document or snapshot cut and no history ahead of its document; 300 more, read while they were made, nothing missing in 2,438 lists, 6,271 reads and 2,786 histories.

**Known on this machine.** `Plata and Cromo hold the same shaded picture…` (`lettering`) takes more than 5 s, the limit of a bare `bun test`, on `main` too. With the repository's runner it passes.

**Not run:** the rest of the suite (`packages`, the fidelity files and others of the server), Windows, macOS, Firefox, WebKit, a disk really full or read-only (their errors were simulated), a power cut.

---

# L0f, as built on 3ff915d

*Patches: `L0f-tests.patch`, `L0f-change.patch` (on `3ff915d`; they apply on `8f359f5` too, which changed no source) and `L0f-audit.patch` (on `8f359f5`). Runs: `l0f-failing.txt`, `l0f-passing.txt`, `l0f-mutations.txt`. Bun 1.3.10.*

**What it is.** The mark, `replace` and the refusal are general: one rule for typefaces, pieces, and every way of saving. `meet` is the one rule for a typeface that comes from the lab; a piece has the same rule in its own module, because its undo and its states are its own.

## What differs from the paper

| Paper | Built | Why |
| --- | --- | --- |
| `markOf` in `documents.ts` | in `history.ts`, beside `replace`; the header and `basedOn` in a new `mark.ts` | `replace` needs it, and HTTP stays out of the history |
| `Basis` is one of three | `mark` and `number` can go together, with a wording of its own for the number | an accept of a piece compares `rev` and says `ACCEPT_OUTDATED`, as today |
| “Holds other content” | compared without `rev` or `updatedAt`, and the order of the keys does not count | otherwise a file written again by another program would refuse an accept with no mark |
| A damaged `history/<n>` | says nothing, and the change goes on; one that cannot be read (EIO) stops it with a 500 and nothing written | damaged for ever would block for ever |
| Accept after a 409: sent again if it was an ordinary step | so for a typeface. **A piece is not accepted again by itself** | accepting a piece replaces it whole; `main` asks for another look, and that stays |
| The dashboard never shows text 4 | it does in one case: an accept is refused and what the lab has cannot be read | else the click would do nothing and say nothing |
| The snapshot cannot be kept: nothing is exchanged | so with the typeface on screen. When **opening** one whose old copy is another, it opens; the snapshot stays in the window, with the notice and the button that exist | there is nothing on screen to protect, and refusing would leave the typeface impossible to open |
| `local/<id>` keeps its mark | in a key of its own, `mark/<id>`, valid only for its number | inside the typeface it would end up saved |
| A lab with no marks is compared by the work alone | so in `meet`; opening goes as today | the tests of `main` have such a lab |
| `apps/mcp` | no change. In automatic mode the refusal becomes a proposal, with the sentence proposals have | an agent sends no mark and learns nothing new |

Work left by a window that died is not kept twice: it has its own offer. Opening asks the history before the last look for unsaved edits, so an edit made meanwhile is not lost.

## Where it meets L3a

- A restore from the Trash moves a folder to a free id and never goes through `replace`: no document is replaced.
- Under another id, `relabel` rewrites the id in the document and in its whole history alike. The mark changes and the history still agrees, so an accept with no mark goes on, and one over another document is refused (tested in `another.test.ts`).
- Creating goes through `replace` with `mark: null`. The refusal of a projects folder or a Trash that cannot be read comes before, in `freeId`, untouched.
- `trash.test.ts`: 27 pass, unchanged. No test of `main` was edited.

## Runs

| Run | Result |
| --- | --- |
| The new tests on `3ff915d` | 9 pass, 50 fail (one is `conflict.test.ts`, whose function does not exist there). The 9 are guards |
| The tests there were of accept, restore and save, with the tests patch alone (10 files) | 298 pass, 1 skip, 0 fail |
| With the change: all of `apps/server/src`, `apps/mcp`, `apps/web/src` (47 files) | first run 712 pass, 1 skip, **2 fail**; second run of the same tree 714 pass, 1 skip, 0 fail |
| `tsc -b` and the `tsc` of `apps/web` | clean. `tsc -b` alone does not look at `apps/web` |
| `identity.ts` | the same as `3ff915d` |
| On `8f359f5` with the three patches: `extract.ts --strict`, `reconcile.ts --check` | 3,598 rows, 0 without a decision, 0 orphans; 0 unexplained, 0 lacking |

**The two failures are of `main` too, and are limits of time.** `off-thread` has 30 s and takes 11 to 12 alone on both trees. “A read someone asked for first…” in `lettering.test.ts` waits a fixed 20 ms: interleaved, it failed 4 of 60 times without the change and 2 of 60 with it, and nearly always on a busy machine. It deserves its own fix.

**Mutations.** 47, all caught at the end. In the first pass 6 lived. Five brought a test or an assertion: the number left out of the mark, the same work as on screen, “higher or equal”, and «Conservar lo mío» without the mark, of a typeface and of a piece. The sixth showed a branch that did nothing, which was removed. Not tried by a mutation: the comparison moved out of the turn, or before the read; `replace` does both in one function, and its callers hold the turn.

**Tried once by hand, not in the patch:** the dashboard's code against the real lab in one process: a save, a file changed underneath, «Conservar lo mío», an accept after another window saved, a lab that went back.

**Not run:** `packages/`, a browser, `walk.ts`, `agent-surface.ts` (a run was cut at its limit of 100 s), Windows, macOS. `spanish.ts --check` is out of date on `3ff915d` already and was left so.

**Kind.** Visible: texts 1 to 4, and only when another document takes the place of one. **Way back.** Revert the PR alone. Nothing on the disk changes; the browser keeps some `mark/<id>` keys that nobody reads.
