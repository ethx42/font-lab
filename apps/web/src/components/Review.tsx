import { useMemo, useState } from 'react'
import { allDefs, asleep, canAccept, CHARSETS, defsOf, isEmptyDrawing, isSkin, openLetters, outerLibrary, owedChars, wanted, type Check, type Finding, type Project } from '@lab/engine'
import { useStore } from '../lib/store'
import { glyphDef } from '../lib/engine'
import { skinLabel } from '../lib/skin'
import { retry, useChecks, useFindings, useJudge, wantIt, watchIt, watchKeys } from '../lib/judge'
import { Against, Failed, goToLetter, Letters, Triangle, wantHint } from './Judge'

type Level = 'error' | 'warn' | 'info' | 'ok'
type Item = { key: string; level: Level; title: string; detail?: string; fix?: string; letters?: string[]; about?: Finding | Check }

/** What the file needs besides its letters, and what is already in order. */
const readiness = (p: Project, found: Check[] | null): Item[] => {
  const inked = (ds: ReturnType<typeof defsOf>) => ds.filter((d) => d.name !== '.notdef' && d.category !== 'space' && !isEmptyDrawing(p, d.name)).length
  const defs = defsOf(p), wanted = CHARSETS[p.charset as keyof typeof CHARSETS], owed = p.blank ? 0 : owedChars(p).length
  const total = outerLibrary(p.library) ? defs.length + owed : Array.isArray(wanted) ? Math.max(wanted.length, defs.length) : defs.length
  const say = (key: string, ok: boolean, title: string, detail: string, level: Level = 'warn'): Item => ({ key, level: ok ? 'ok' : level, title, ...(!ok && { detail }) })
  const inPanel = 'en «Familia y metadatos», en el inspector.', { family, license, licenseUrl, vendor, version, designer } = p.meta
  return [
    p.blank ? say('glifos', inked(defs) > 0, `Letras: ${inked(defs)} de ${allDefs(p).filter((d) => d.name !== '.notdef' && d.category !== 'space').length}. Sale lo que hay dibujado o conservado`, 'Todavía no hay ninguna letra: dibuja la primera o consérvala desde Glifos.', 'error')
      : say('glifos', defs.length >= total, `Glifos: ${defs.length} de ${total} del juego «${p.charset}»`, owed ? 'Hasta que esté el juego completo no se puede generar el release.' : 'Los que faltan no saldrán en los archivos.', owed ? 'error' : 'warn'),
    say('familia', !!family.trim(), `Familia: ${family || 'sin nombre'}`, `Ponle nombre ${inPanel}`, 'error'),
    say('licencia', license !== 'All rights reserved' && !!licenseUrl, `Licencia: ${license}${licenseUrl ? '' : ' (falta URL)'}`, `Elige licencia y pon su URL ${inPanel}`),
    say('vendor', /^[A-Z0-9]{4}$/.test(vendor) && vendor !== 'NONE', `Vendor ID: ${vendor}`, `Cuatro letras que te identifican como autor, ${inPanel}`),
    say('version', /^\d+\.\d{3}$/.test(version), `Versión: ${version}`, `Con el formato 1.000, ${inPanel}`),
    ...(p.skin && !isSkin(p.skin.id) ? [say('piel', false, `La piel «${p.skin.id}» no está en este laboratorio`, 'No se dibuja, ni aquí ni en los archivos. Quítala o elige otra.')] : []),
    // the letters it leaves bare have a check of their own
    ...(p.skin && isSkin(p.skin.id) && found && !found.some((c) => c.id === 'skin.undressed') ? [say('piel', true, `Piel ${skinLabel(p.skin.id)}: viste todas las letras`, '')] : []),
    say('autor', !!designer, `Diseño: ${designer || 'sin autor'}`, `Firma la fuente ${inPanel}`),
  ]
}

/** The same trouble in several weights is one trouble: «… (Light, Bold)». */
const byWeight = (checks: Check[], weights: string[]): Check[] => {
  const out: (Check & { at: string[]; stem: string })[] = []
  for (const c of checks) {
    const at = weights.find((w) => c.title.endsWith(` (${w})`)), stem = at ? c.title.slice(0, -at.length - 3) : c.title, same = at && out.find((x) => x.id === c.id && x.stem === stem && x.at.length)
    if (!same) out.push({ ...c, stem, at: at ? [at] : [] })
    else Object.assign(same, { at: [...same.at, at], title: `${stem} (${[...same.at, at].join(', ')})`, detail: `${same.detail} ${at}: ${c.detail}`, glyphs: c.glyphs && [...new Set([...(same.glyphs ?? []), ...c.glyphs])] })
  }
  return out.map(({ at, stem: _, ...c }) => (at.length > 1 ? { ...c, detail: `${at[0]}: ${c.detail}` } : c))
}

const CHIPS = 18
/** The letters a notice is about; each one opens. */
const Chips = ({ names }: { names: string[] }) => {
  const [all, setAll] = useState(false), project = useStore((s) => s.project)
  if (!names.length) return null
  return (
    <div className="chips">
      {(all ? names : names.slice(0, CHIPS)).map((n) => { const u = glyphDef(n, project)?.unicode; return <button key={n} className="btn sm" onClick={() => goToLetter(n)} title={`Abrir «${n}»`}>{u != null && u > 0x20 ? String.fromCodePoint(u) : n}</button> })}
      {!all && names.length > CHIPS && <button className="btn sm ghost" onClick={() => setAll(true)}>y {names.length - CHIPS} más</button>}
    </div>
  )
}

/** All the cases behind one sentence, each a way in. */
const Each = ({ all }: { all: NonNullable<Finding['each']> }) => {
  const [whole, setWhole] = useState(false), project = useStore((s) => s.project), byChar = useMemo(() => new Map(allDefs(project).flatMap((d) => (d.unicode == null ? [] : [[String.fromCodePoint(d.unicode), d.name] as const]))), [project])
  return <details className="each"><summary>Ver los {all.length}</summary><div className="chips">{all.slice(0, whole ? all.length : 24).map(({ id, letters }) => { const name = byChar.get([...letters[0]][0]); return <button key={id} className="btn sm" disabled={!name} onClick={() => name && goToLetter(name)}>{letters.join(' / ')}</button> })}{!whole && all.length > 24 && <button className="btn sm ghost" onClick={() => setWhole(true)}>y {all.length - 24} más</button>}</div></details>
}

const Accept = ({ x }: { x: Finding | Check }) => <button className="btn sm ghost" onClick={() => wantIt(x)} title={wantHint(x)}>Lo quiero así</button>

const Row = ({ it, kept }: { it: Item; kept?: boolean }) => {
  const project = useStore((s) => s.project), { about } = it
  const act = about && (kept ? <button className="btn sm ghost" onClick={() => watchIt(about)}>Volver a avisar</button> : (it.level === 'warn' || it.level === 'error') && canAccept(about) ? <Accept x={about} /> : null)
  if (about && 'kind' in about)
    return (
      <div className="issue change" data-tone={about.change} data-many={!!about.each}>
        <Letters f={about} project={project} scope="rel" size={26} />
        <div className="grow">{!kept && about.change === 'worse' && <Triangle />}{it.title}{about.each ? <Each all={about.each} /> : !about.letters.length && <Chips names={about.glyphs} />}</div>
        {act}
      </div>
    )
  if (!it.detail && !it.letters?.length) return <div className="issue">{it.title}</div>
  return (
    <details className="issue" open={it.level === 'error'}>
      <summary><span className="grow">{it.title}</span>{!!it.letters?.length && <span className="muted tnum">{it.letters.length} {it.letters.length === 1 ? 'letra' : 'letras'}</span>}</summary>
      {it.detail && <p className="muted">{it.detail}</p>}
      <Chips names={it.letters ?? []} />
      {(it.fix || act) && <div className="fix-row">{it.fix && <span className="grow">{it.fix}</span>}{act}</div>}
    </details>
  )
}

const Section = ({ title, tone, items, folded, kept }: { title: string; tone: string; items: Item[]; folded?: boolean; kept?: boolean }) => {
  if (!items.length) return null
  const rows = items.map((it) => <Row key={it.key} it={it} kept={kept} />), head = <><span className={`sev ${tone}`}>{items.length}</span> <b>{title}</b></>
  return folded ? <details className="review-g"><summary>{head}</summary>{rows}</details> : <section className="review-g"><h3>{head}</h3>{rows}</section>
}

/** Everything that stands between the font and its release, in one list: the lab checks, the file's data and what the last changes made worse. */
export const Review = () => {
  const project = useStore((s) => s.gestureStart ?? s.project), checks = useChecks(project), { worse, better, kept } = useFindings(), judging = useJudge((s) => s.status), work = useJudge((s) => s.about === 'work')
  const items = useMemo(() => {
    const found = checks?.status === 'ready' ? byWeight(checks.value, project.masters.map((m) => m.name)) : [], quiet = found.filter((c) => c.severity !== 'info' && openLetters(project, c) === null)
    const ofCheck = (c: Check): Item => ({ key: c.id + c.title, level: c.severity, title: c.title, detail: c.detail, fix: c.fix, letters: quiet.includes(c) ? c.glyphs : openLetters(project, c) ?? [], about: c })
    const ofFinding = (f: Finding): Item => ({ key: f.id, level: f.kind === 'broken' && f.change === 'worse' ? 'error' : f.change === 'worse' ? 'warn' : 'ok', title: f.text, about: f })
    // the check says which characters are missing: its line replaces the bare count
    const ready = readiness(project, checks?.status === 'ready' ? checks.value : null).filter((x) => x.key !== 'glifos' || x.level !== 'warn' || !found.some((c) => c.id.startsWith('coverage.')))
    // what breaks the file is in the checks too, with its remedy: said once
    const changes = work ? worse.filter((f) => f.kind !== 'broken' || checks?.status !== 'ready').map(ofFinding) : [], all = [...changes, ...found.filter((c) => !quiet.includes(c)).map(ofCheck), ...ready, ...(work ? better.map(ofFinding) : [])]
    const live = new Set(work ? [...kept, ...worse].flatMap((f) => [f, ...(f.each ?? [])]).map((f) => f.id) : [])
    return { of: (l: Level) => all.filter((x) => x.level === l), quiet: [...(work ? kept.map(ofFinding) : []), ...wanted(project).flatMap((f) => { const each = f.each?.filter((x) => !live.has(x.id)); return f.each ? (each!.length ? [{ ...f, each }] : []) : live.has(f.id) ? [] : [f] }).map(ofFinding), ...quiet.map(ofCheck)] }
  }, [project, checks, worse, better, kept, work])
  const blocks = items.of('error'), silent = checks?.status === 'ready' ? asleep(project, checks.value) : [], warns = items.of('warn'), busy = checks?.status === 'busy', failed = checks?.status === 'error' || judging === 'error'
  return (
    <section className="card review" aria-busy={busy || judging === 'busy'}>
      <div className="card-h"><span className="grow">Revisión</span><span className="muted" role="status" style={{ fontWeight: 400 }}>{busy || judging === 'busy' ? 'Revisando…' : failed ? 'Sin terminar' : blocks.length ? 'No está lista para publicar' : warns.length ? `${warns.length} por revisar` : 'Sin avisos'}</span></div>
      <div className="card-b">
        {checks?.status === 'error' && <p className="judge-failed" role="alert">No se pudo revisar la fuente: esta lista no está completa. <button className="btn sm" onClick={retry}>Reintentar</button></p>}
        <Section title="Impide publicar" tone="fail" items={blocks} />
        {busy && <div className="review-skel" aria-label="Revisando la fuente">{[78, 64, 70].map((w) => <span key={w} className="skel" style={{ width: `${w}%`, height: 14 }} />)}</div>}
        <Section title="Conviene revisar" tone="warn" items={warns} />
        <Section title="Lo quieres así" tone="info" items={items.quiet} folded kept />
        {silent.length > 0 && <div className="issue change"><span className="grow">{silent.length === 1 ? 'Un aviso que aceptaste no aparece ahora' : `${silent.length} avisos que aceptaste no aparecen ahora`}. Si vuelve{silent.length > 1 ? 'n' : ''}, no se dirá.</span><button className="btn sm ghost" onClick={() => watchKeys(silent)}>Volver a avisar</button></div>}
        <Section title="Para saber" tone="info" items={items.of('info')} folded />
        <Section title="En orden" tone="pass" items={items.of('ok')} folded />
        {judging === 'error' && checks?.status !== 'error' && <Failed />}
        {work ? <Against /> : <span className="against">Esta revisión es de tu fuente, sin la propuesta que estás viendo.</span>}
      </div>
    </section>
  )
}
