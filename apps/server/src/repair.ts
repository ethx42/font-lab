import { lstat, readdir, rm } from 'node:fs/promises'
import { basename, dirname, join, relative, sep } from 'node:path'
import { isItalic, isLibrary, isSkin, isStatic, wholePlaces, type Project } from '@lab/engine'
import { CompositionSchema, SCHEMA_VERSION, migrate, type Composition } from '@lab/lettering'
import { absent, aside, readBytes, readHead, readJson, readText, writeWhole } from './disk'
import { HttpError, Unopenable, behind, diskCause, diskCode, inReading, notFound, type Choice, type Good, type Recover, type Trouble } from './errors'
import { checkProject } from './gate'
import { appliedIn, changedSince, readSave, type Basis, type HistoryEntry } from './history'
import { move } from './trash'

/** What a document that cannot be opened is, and the way back from its own past. Reading here writes nothing. */

/** Whole, and not a document this lab understands. `newer`: `why` is the thing it names that this lab does not have. `unclear`: the fields that do not fit. */
class Foreign { constructor(readonly kind: 'newer' | 'unclear', readonly why: string) {} }
/** What is stored, as it is, when this lab can open it; null when no lab would have written it. */
type Reading<T> = (raw: any) => T | Foreign | null

const isObject = (raw: unknown): raw is Record<string, any> => !!raw && typeof raw === 'object' && !Array.isArray(raw)
/** `{}` too is damage: there is no word in it of a document of any lab, so nothing is lost by going back. With a single field, it is not for the lab to say. */
const holdsNone = (raw: unknown) => !isObject(raw) || !Object.keys(raw).length
const shown = (word: unknown) => `«${String(word).slice(0, 40)}»`
const unfit = (fields: string[]) => new Foreign('unclear', [...new Set(fields)].slice(0, 3).join(', '))

/** The lists ask these two of every typeface, and one that has no answer would leave them without the others. */
const drawable = (p: any) => { try { isItalic(p); isStatic(p); return true } catch { return false } }
/** Only what opening it needs, so that what opened yesterday opens today: the rest of the schema is asked at the door (`checkProject`). A place that leaves an axis out is whole here, and stays short in the file. */
const project: Reading<Project> = (raw) => {
  if (holdsNone(raw)) return null
  const { library, skin } = raw
  if (typeof library === 'string' && !isLibrary(library)) return new Foreign('newer', `usa las letras ${shown(library)}, que este laboratorio no tiene`)
  if (typeof skin?.id === 'string' && !isSkin(skin.id)) return new Foreign('newer', `lleva la piel ${shown(skin.id)}, que este laboratorio no tiene`)
  const fits = { id: typeof raw.id === 'string', rev: Number.isInteger(raw.rev), 'meta.family': typeof raw.meta?.family === 'string', masters: Array.isArray(raw.masters) && raw.masters.length > 0 && drawable(raw) }
  const wrong = Object.entries(fits).flatMap(([field, ok]) => (ok ? [] : [field]))
  return wrong.length ? unfit(wrong) : wholePlaces(raw as Project)
}
/** A save is only worth going back to if it could be saved again. */
const savedProject: Reading<Project> = (raw) => {
  const p = project(raw)
  if (!p || p instanceof Foreign) return p
  try {
    return checkProject(p)
  } catch (e) {
    if (e instanceof HttpError) return unfit(['project'])
    throw e
  }
}
const composition: Reading<Composition> = (raw) => {
  if (holdsNone(raw)) return null
  const { schemaVersion } = raw
  if (typeof schemaVersion === 'number' && schemaVersion > SCHEMA_VERSION) return new Foreign('newer', `es de la versión ${schemaVersion} del formato, y este laboratorio entiende hasta la ${SCHEMA_VERSION}`)
  const read = CompositionSchema.safeParse(migrate(raw))
  if (read.success) return read.data
  // a word where this lab has a list of them, and it is not in the list: no damage writes one
  for (const { code, path } of read.error.issues) {
    const word = path.reduce<any>((at, key) => at?.[key as string], raw)
    if ((code === 'invalid_value' || code === 'invalid_union') && typeof word === 'string' && word) return new Foreign('newer', `usa ${shown(word)} en ${path.join('.')}, que este laboratorio no tiene`)
  }
  return unfit(read.error.issues.map((i) => i.path.join('.')))
}

/** One document with a past, and how to read it. */
export type Stored<T> = {
  /** The projects folder. */
  root: string
  path: string
  folder: string
  proposals: string
  /** the folder of its typeface, for whoever has to look for it */
  home: string
  /** the number of its first save */
  first: number
  read: Reading<T>
  /** the document inside one of its saves, when it could be saved again */
  saved: Reading<T>
  /** what is inside one, as it stands */
  inside: (save: any) => unknown
  /** what it is called, from as much of it as there is */
  title: (raw: any) => string
  subject: (title: string) => string
  /** the same, for a program */
  named: (title: string) => { family: string } | { piece: string }
}
export const typefaceIn = (dir: string, id = basename(dir)): Stored<Project> => ({
  root: dirname(dir), path: join(dir, 'project.json'), folder: join(dir, 'history'), proposals: join(dir, 'proposals.json'), first: 0, home: id,
  read: project, saved: (save) => savedProject(save?.project), inside: (save) => save?.project,
  title: (raw) => (typeof raw?.meta?.family === 'string' ? raw.meta.family : id), subject: (title) => `la tipografía «${title}»`, named: (family) => ({ family }),
})
export const pieceIn = (dir: string, name: string): Stored<Composition> => ({
  root: dirname(dirname(dir)), path: join(dir, `${name}.json`), folder: join(dir, 'history', name), proposals: join(dir, 'proposals.json'), first: 1, home: basename(dirname(dir)),
  read: composition, saved: (save) => composition(save?.composition), inside: (save) => save?.composition,
  title: () => name, subject: (title) => `la pieza «${title}»`, named: (piece) => ({ piece }),
})

/** undefined when there is none, null when what is there does not parse. Any other failure to read says nothing of the file, and is thrown. */
const parsed = (path: string) => readJson(path).catch((e) => { if (e instanceof SyntaxError) return null; throw e })
/** What a folder holds. Only one that is not there is empty. */
const namesOf = (folder: string) => readdir(folder).catch((e) => { if (absent(e)) return [] as string[]; return inReading(folder)(e) })
const revsOf = (names: string[]) => names.flatMap((f) => /^(\d+)\.json$/.exec(f)?.[1] ?? []).map(Number)
const digestOf = (bytes: Uint8Array) => new Bun.CryptoHasher('sha256').update(bytes).digest('hex').slice(0, 32)
/** In the place of the digest of a file that is not there. */
const LOST = 'lost'

/** The revision the file says it is at, however damaged what follows is. */
const revOf = async (path: string) => {
  const bytes = await readBytes(path), said = bytes && /^ {2}"rev": (\d+),?\r?\n/m.exec(new TextDecoder().decode(bytes))?.[1]
  return said ? Number(said) : undefined
}

/** What a save says of itself, without the document it holds, which comes after it. One not written as the lab writes them is read whole. */
const sayOf = async (path: string): Promise<any> => {
  const head = await readHead(path, 8192), said = head && new TextDecoder().decode(head), end = said ? said.search(/,\r?\n {2}"(project|composition)": /) : -1
  if (!said) return
  try {
    if (end > 0) return JSON.parse(`${said.slice(0, end)}}`)
  } catch { /* whole, then */ }
  return parsed(path)
}

const stampOf = (at: string) => at.replace(/\W/g, '')
/** A revision that a recovery passed over, out of the history under a name nothing else reads. */
const ASIDE = /^(\d+)\.json\.(\w+)\.descartada$/

type Known = { line: boolean; proposal?: string; /** a recovery: the revision it brought back */ recovers?: number; at: string }
/**
 * Whether each revision was the document's. A save goes to the history, then into the document, then into the list, so it was if it has its line, if the document says so,
 * if another was saved on top of it, or if its proposal is noted as accepted by it. It was not, if the document says so, if its proposal went in as another, or if a recovery passed it over.
 * What is left is `maybe`: the last save before a stop, with nothing to tell whether it reached the document. That its proposal was rejected tells nothing: it can be while the document cannot be read.
 */
const judge = async <T>({ path, folder, proposals: list }: Stored<T>) => {
  const [at, text, names, proposals] = await Promise.all([revOf(path), readText(join(folder, 'index.jsonl')), namesOf(folder), parsed(list)])
  const files = new Map(revsOf(names).map((rev) => [rev, `${rev}.json`]))
  // a line cut short was begun all the same, once the document was in its place
  const lines = new Set([...(text ?? '').matchAll(/^\{"rev":(\d+),/gm)].map((m) => Number(m[1])))
  const known = new Map<number, Known>()
  // its line says all that is asked of a save here. Only those without one are looked into, one after another: they may be hundreds, and large
  const listed = new Map((text ?? '').split('\n').flatMap((line) => { try { const e = JSON.parse(line); return Number.isInteger(e?.rev) ? [[e.rev as number, e] as const] : [] } catch { return [] } }))
  const learn = async (revs: Iterable<number>) => {
    for (const rev of revs) {
      const save = listed.get(rev) ?? (await sayOf(join(folder, files.get(rev) ?? `${rev}.json`)))
      known.set(rev, { line: lines.has(rev), proposal: save?.proposal, at: String(save?.at ?? ''), ...(Number.isInteger(save?.recovers) && { recovers: save.recovers }) })
    }
  }
  const weigh = () => {
    const was = new Set<number>(), passed = new Set<number>(), copies = new Map<number, number>()
    for (const [rev, { line, recovers }] of [...known].sort(([a], [b]) => b - a)) {
      // one that did not get to its end tells nothing of the others
      if (recovers !== undefined && !line && rev !== at && !was.has(rev)) copies.set(rev, recovers)
      else {
        const from = recovers ?? rev - 1
        was.add(from)
        for (let r = from + 1; r < rev; r++) passed.add(r)
      }
    }
    return { was, passed, copies }
  }
  await learn(new Set([...lines, ...files.keys()]))
  const { copies: cut } = weigh(), saved = [...known].flatMap(([rev, k]) => (k.recovers !== undefined && !cut.has(rev) ? [k.at] : []))
  // a recovery that got to its end is in the list, or is one of the saves; what another took out of the history is still in doubt
  const ended = new Set([...[...(text ?? '').matchAll(/"at":"([^"]+)"/g)].map((m) => m[1]!), ...saved].map(stampOf)), aside = new Map<number, string>()
  for (const name of names) {
    const [, rev, stamp] = ASIDE.exec(name) ?? []
    if (rev && !files.has(Number(rev)) && !ended.has(stamp!)) aside.set(Number(rev), name)
  }
  for (const [rev, name] of aside) files.set(rev, name)
  await learn(aside.keys())
  const { was, passed, copies } = weigh()
  const furthest = Math.max(-1, ...was, ...lines)
  const verdict = (rev: number): 'yes' | 'no' | 'maybe' => {
    const { line, proposal } = known.get(rev)!, behind = at !== undefined && rev > at
    if (rev === at || was.has(rev)) return 'yes'
    // labs of before wrote the line first
    if (line) return behind ? 'maybe' : 'yes'
    const p = proposal && Array.isArray(proposals) ? proposals.find((x) => appliedIn([{ rev, proposal } as HistoryEntry], String(x?.id)) !== undefined) : undefined
    if (p?.status === 'accepted') return p.appliedRev === rev ? 'yes' : 'no'
    return passed.has(rev) || (behind && at >= furthest) ? 'no' : 'maybe'
  }
  return { files: new Map([...files].sort(([a], [b]) => b - a)), aside, copies, verdict, lines, next: Math.max(-1, at ?? -1, ...lines, ...files.keys()) + 1 }
}

/** A revision that is whole and not understood comes after those that are, so nothing goes back past it. `reads`: the newest that is, `short` when it was not looked for to the end. */
type Beyond = { rev: number; content: Foreign; reads?: Good; short?: boolean }
/** How many that are not understood are looked into for one that is: a newer lab may have saved hundreds, and every list asks. */
const ENOUGH = 20
/**
 * The newest revision that was the document's and can be read, and with it the newer ones that may have been. Null when none can.
 * From the newest, and no further than the answer.
 */
const lastGood = async <T>(doc: Stored<T>) => {
  const { files, copies, verdict, ...known } = await judge(doc), all: (Choice & { content: T })[] = [], passed: number[] = []
  let beyond: Beyond | undefined, foreigners = 0
  for (const [rev, name] of files) {
    const told = verdict(rev)
    if (told === 'no') continue
    const save = await parsed(join(doc.folder, name)), content = doc.saved(save)
    if (!content) { passed.push(rev); continue }
    if (content instanceof Foreign) { beyond ??= { rev, content }; if (all.length || ++foreigners === ENOUGH) break; continue }
    all.push({ rev, at: String(save.at ?? ''), message: String(save.message ?? ''), sure: told === 'yes', content })
    if (told === 'yes' || beyond) break
  }
  const [newest] = all, reads = newest && { rev: newest.rev, at: newest.at }
  if (beyond) return { beyond: { ...beyond, ...(reads ? { reads } : foreigners === ENOUGH && files.size > ENOUGH && { short: true }) }, saves: files.size }
  // a recovery cut short is worth something only when what it brought back is lost
  const found = all.filter((x) => !all.some((y) => y.rev === copies.get(x.rev))), best = found.find((x) => x.sure) ?? found[0]
  if (!best) return { saves: files.size }
  const recover: Recover = { rev: best.rev, at: best.at, ...(found.some((x) => !x.sure) && { choices: found.map(({ content: _, ...c }) => c) }), ...(passed.length && { passed }) }
  return { saves: files.size, good: { ...known, content: best.content, recover, reads: reads!, found, never: (rev: number) => [...files.keys()].filter((r) => r !== rev && !known.lines.has(r) && verdict(r) !== 'yes') } }
}

type Past<T> = Awaited<ReturnType<typeof lastGood<T>>> | null
/** With nothing to go back to, or nothing that may be, what is left of the work. */
const leftOf = (saves: number, reads?: Good, short?: boolean) =>
  short ? `Este laboratorio no puede leer las ${ENOUGH} revisiones más nuevas de su historial, que guarda ${saves}. Las demás no se han mirado.`
  : !reads ? 'Ninguna de las revisiones de su historial se puede leer en este laboratorio. Su carpeta sigue en el disco.'
  : saves === 1 ? `Su historial guarda la revisión ${reads.rev}, que este laboratorio lee bien.`
  : `Su historial guarda ${saves} revisiones, y la más nueva que este laboratorio lee bien es la ${reads.rev}.`
/** What the past of a damaged document has, as part of the sentence. Null: it could not be read. */
const pastOf = <T>(past: Past<T>) => {
  if (!past) return 'Su historial no se deja leer ahora: vuelve a mirarlo en un momento.'
  const { good, beyond, saves } = past
  if (beyond) {
    const { rev, content: { kind, why }, reads, short } = beyond
    return `${kind === 'newer' ? `Su revisión ${rev} ${why}: actualiza el laboratorio antes de recuperarla, para no perder lo último.` : `Su revisión ${rev} está entera, pero este laboratorio no la entiende: no le encaja «${why}». No se vuelve a una anterior, para no perder lo último.`} ${leftOf(saves, reads, short)}`
  }
  if (!good) return 'Ninguna de sus revisiones se puede leer. Su carpeta sigue en el disco, por si tienes una copia de seguridad del archivo.'
  const { rev, choices } = good.recover
  if (!choices) return `Su historial conserva la revisión ${rev}, la última que se puede leer.`
  if (choices.length === 1) return `Su historial conserva la revisión ${rev}, aunque no se sabe si llegó a guardarse.`
  return `Su historial conserva las revisiones ${namesOfRevs(choices)}, y no se sabe si la más nueva llegó a guardarse.`
}
const namesOfRevs = (choices: Choice[]) => new Intl.ListFormat('es').format(choices.map((c) => String(c.rev)))
const foreign = ({ kind, why }: Foreign, subject: string) =>
  kind === 'newer' ? `Este laboratorio no puede abrir ${subject}: ${why}. Actualiza el laboratorio para abrirla. Su archivo no se ha tocado.`
  : `Este laboratorio no entiende el archivo de ${subject}: no le encaja «${why}». Puede venir de otra versión del laboratorio o haberse cambiado fuera de él, y no se sabe cuál de las dos. Su archivo no se ha tocado: prueba a actualizar el laboratorio y, si sigue igual, repón una copia de seguridad.`
const codeOf = (e: unknown) => (e as { code?: string }).code ?? ''
const locked = (e: unknown) => ['EACCES', 'EPERM'].includes(codeOf(e))
const shut = (e: unknown, file: string, subject: string) => {
  const code = codeOf(e)
  return locked(e)
    ? `El laboratorio no tiene permiso para leer el archivo de ${subject}. No se ha cambiado nada: da permiso de lectura a ${shown(file)} y a su carpeta, y vuelve a abrirla.`
    : `El disco no dejó leer el archivo de ${subject}${code && ` (${code})`}. No se ha cambiado nada: comprueba que el disco está conectado y vuelve a abrirla.`
}

/** Something has its name, and is no file: a link that leads nowhere, or a folder where there was a document. A folder with no past is only a folder. */
const inItsPlace = async (path: string, subject: string, saves: number) => {
  const what = await lstat(path).catch((e) => { if (absent(e)) return; throw e })
  return what?.isSymbolicLink() ? `El archivo de ${subject} es un enlace, y el archivo al que lleva no está. No se ha cambiado nada: conecta el disco donde está, o vuelve a ponerlo en su sitio.`
  : what?.isDirectory() && saves ? `En el lugar del archivo de ${subject} hay una carpeta, ${shown(basename(path))}. No se ha cambiado nada: llévala a otro sitio y vuelve a abrirla.`
  : undefined
}

/**
 * The document, or null when there is none and there never was. `Unopenable` for all the rest: a file that holds no document, one that this lab does not understand, one that the disk does not let read,
 * and a past with no file. A first save that did not get to its file is no past: it was never the document, and whoever makes it again finds the place free (see `keepOther`).
 */
export const open = async <T>(doc: Stored<T>): Promise<T | null> => {
  const { path, folder, first } = doc, bare = doc.title(undefined)
  const strict = <R>(run: Promise<R>) => run.catch((e) => { throw new Unopenable({ kind: 'unreadable', why: shut(e, basename(path), doc.subject(bare)) }, bare, undefined, locked(e) ? 422 : 503) })
  const pastIn = () => lastGood(doc).catch((e) => (console.warn(`[font-lab] ${folder}: ${e}`), null))
  const broken = async (kind: 'damaged' | 'lost', digest: string): Promise<never> => {
    const past = await pastIn(), good = past?.good, reads = past?.beyond?.reads, title = doc.title(good?.content), subject = doc.subject(title)
    throw new Unopenable({
      kind, digest, ...(good && { recover: good.recover }), ...(reads && { reads }),
      why: `${kind === 'lost' ? `Falta el archivo de ${subject}, así que no se puede abrir.` : `El archivo de ${subject} está dañado y no se puede abrir.`} No se ha cambiado nada. ${pastOf(past)}`,
    }, title, good?.content)
  }
  const raw = await strict(parsed(path))
  if (raw !== undefined) {
    const content = raw === null ? null : doc.read(raw)
    if (content instanceof Foreign) {
      const past = await pastIn(), reads = past?.good?.reads ?? past?.beyond?.reads
      throw new Unopenable({ kind: content.kind, ...(reads && { reads }), why: `${foreign(content, doc.subject(doc.title(raw)))} ${past ? leftOf(past.saves, reads, past.beyond?.short) : pastOf(null)}` }, doc.title(raw))
    }
    if (content) return content
    const bytes = await strict(readBytes(path)), again = bytes && await new Blob([bytes]).json().then((x) => doc.read(x), () => null)
    // it was put right, or taken away, between the two readings
    return !bytes || again ? open(doc) : broken('damaged', digestOf(bytes))
  }
  // a project comes from the bin and goes to it in one step, so one look at the folder tells a file that is lost from one that was not here yet
  const names = await strict(namesOf(dirname(path)))
  if (names.includes(basename(path))) {
    if ((await strict(parsed(path))) !== undefined) return open(doc)
    const why = await strict(inItsPlace(path, doc.subject(bare), revsOf(await strict(namesOf(folder))).length))
    if (why) throw new Unopenable({ kind: 'unreadable', why }, bare)
    return null
  }
  if (!names.length) return null
  const saves = revsOf(await strict(namesOf(folder)))
  // its line comes after its file, and so does a second save
  if (saves.every((rev) => rev === first) && !(await strict(readText(join(folder, 'index.jsonl'))))?.trim()) return null
  return broken('lost', LOST)
}

/**
 * One save of its history and the document in it, or undefined when there is none. One that cannot be opened is refused by its number, and says nothing against the document or the other saves:
 * it carries no `trouble`, which is the document's own. `changing`: it is read for a change, which a history that is shut stops as it stops any other.
 */
export const openSave = async <T>(doc: Stored<T>, rev: number, changing = false): Promise<{ save: any; content: T } | undefined> => {
  const file = relative(doc.root, join(doc.folder, `${rev}.json`)).split(sep).join('/')
  const which = async () => { const seen = await glance(open(doc)).catch(() => null), title = seen?.title ?? doc.title(seen?.content); return { title, whose: doc.subject(title) } }
  const refused = (kind: Trouble['kind'], title: string, why: string) => new HttpError(422, why, { code: 'save-unopenable', data: { rev, kind, ...doc.named(title), file } })
  const save = await readSave(doc.folder, rev).catch(async (e) => {
    if (e instanceof SyntaxError) return null
    if (changing) await behind(doc.folder)(e).catch((x) => { if (x.writing) throw x })
    const { title, whose } = await which(), code = codeOf(e)
    if (locked(e)) throw refused('unreadable', title, `El laboratorio no tiene permiso para leer la revisión ${rev} de ${whose}. No se ha cambiado nada: da permiso de lectura a «${file}», dentro de la carpeta de proyectos, y a la carpeta donde está, y vuelve a intentarlo, o elige otra revisión.`)
    throw new HttpError(503, `El disco no dejó leer la revisión ${rev} de ${whose}${code && ` (${code})`}. No se ha cambiado nada: comprueba que el disco está conectado y vuelve a intentarlo.`, { code: 'unreadable', again: true })
  })
  if (save === undefined) return
  const content = doc.read(doc.inside(save))
  if (content && !(content instanceof Foreign)) return { save, content }
  const { title, whose } = await which()
  if (content instanceof Foreign) throw refused(content.kind, title, content.kind === 'newer' ? `La revisión ${rev} de ${whose} ${content.why}. No se ha cambiado nada: actualiza el laboratorio para abrirla, o elige otra revisión.`
    : `La revisión ${rev} de ${whose} está entera, pero este laboratorio no la entiende: no le encaja «${content.why}». Puede venir de otra versión del laboratorio o haberse cambiado fuera de él. No se ha cambiado nada: prueba a actualizar el laboratorio, o elige otra revisión.`)
  throw refused('damaged', title, `La revisión ${rev} de ${whose} está dañada y no se puede abrir. No se ha cambiado nada, y el daño es solo de esa revisión: las demás siguen en el historial. Elige otra, o repón una copia de seguridad de su archivo, «${file}», dentro de la carpeta de proyectos.`)
}

/** In the lab, whether it can be opened or not. */
export const isThere = (opening: Promise<unknown>) => opening.then((x) => !!x, (e) => { if (e instanceof Unopenable) return true; throw e })
/** As the lists tell of it, or null when there is none. With `trouble` it cannot be opened, and `content` is the last of it that can be read. */
export const glance = async <T>(opening: Promise<T | null>): Promise<{ content?: T; title?: string; trouble?: Trouble } | null> =>
  opening.then((content) => content && { content }, (e) => {
    if (e instanceof Unopenable) return { content: e.last as T | undefined, title: e.title, trouble: e.trouble }
    throw e
  })

/** What the designer was told, and the revision they chose. */
export type Told = { digest: string; rev?: number }
export type Mended<T> = { content: T; rev: number; basedOn: Basis; meta: { author: string; message: string; at: string; recovers: number }; written: () => void }
/**
 * The document goes on from one of its revisions, as a new one: nothing is written over, and the damaged file stays beside it.
 * What was in doubt and not chosen, or never was, leaves the history for a name nothing reads: a revision below the document's is taken for one of its own.
 * `put` saves it, through `replace`, and says when it is `written`: from then on nothing is put back. The caller has the locks.
 */
export const mend = async <T>(doc: Stored<T>, { digest, rev: chosen }: Told, put: (made: Mended<T>) => Promise<T>) => {
  const { path, folder } = doc
  const now = await open(doc).then((content) => {
    throw content ? new HttpError(409, `Ya se puede abrir ${doc.subject(doc.title(content))}: no hace falta recuperarla.`) : notFound(basename(path))
  }, (e) => { if (e instanceof Unopenable) return e; throw e })
  const { trouble } = now
  if (trouble.digest === undefined) throw now
  if (trouble.digest !== digest) throw changedSince(trouble)
  const { good: last } = await lastGood(doc)
  if (!last) throw now
  if (chosen === undefined && last.recover.choices) throw new HttpError(409, `No se sabe cuál fue la última revisión que se guardó: puede ser la ${last.recover.choices.map((c) => c.rev).join(' o la ')}. No se cambió nada.`, { trouble })
  const back = last.found.find((x) => x.rev === (chosen ?? last.recover.rev))
  if (!back) throw new HttpError(409, `La revisión ${chosen} no es una de las que se pueden recuperar. No se cambió nada.`, { trouble })

  const at = new Date().toISOString(), stamp = stampOf(at), copy = `${path}.${stamp}.danado`, bytes = await readBytes(path), moved: [string, string][] = []
  let written = false
  try {
    // all of it is undone when the document cannot be put in its place
    await aside(async () => {
      if (bytes) await writeWhole(copy, bytes)
      // back to where they were before a recovery that was cut
      for (const [rev, name] of last.aside) await move(join(folder, name), join(folder, `${rev}.json`))
      for (const rev of last.never(back.rev)) {
        const from = join(folder, `${rev}.json`), to = `${from}.${stamp}.descartada`
        await move(from, to)
        moved.push([from, to])
      }
    })
    const document = await put({
      content: back.content, rev: last.next, basedOn: { damaged: digest }, written: () => { written = true },
      meta: { author: 'designer', message: `Recuperada de la revisión ${back.rev}`, at, recovers: back.rev },
    })
    return { document, from: back.rev, kept: bytes ? basename(copy) : null }
  } catch (e) {
    // once the document is in its place, the copy is the only one there is of the damaged file
    if (!written) {
      if (bytes) await rm(copy, { force: true }).catch(() => {})
      for (const [from, to] of moved) await aside(() => move(to, from)).catch((x) => console.error(`[font-lab] ${to}: ${x}`))
      const cause = diskCause(e, doc.root, doc.home)
      if (cause) throw new HttpError(500, `No se pudo recuperar ${doc.subject(doc.title(back.content))}: ${cause}`, diskCode(e))
    }
    throw e
  }
}
