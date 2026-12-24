import { memo, useEffect, useMemo, useState } from 'react'
import { bare, canAccept, type Check, type Finding, type Project } from '@lab/engine'
import { useStore } from '../lib/store'
import { fontAt, glyphDef } from '../lib/engine'
import { type Answer, pinReference, retry, sayReference, sort, speaksOf, unpinReference, useFindings, useJudge, useJudged, useMarked, wantIt, watchIt } from '../lib/judge'
import { TextLine } from './EngineText'

/** Something got worse here. A triangle in the corner the designer's own marks leave free: neither the shape nor the place is theirs. */
export const Notice = ({ says }: { says?: string }) => (says ? <span className="notice" role="img" aria-label={`Con aviso: ${says}`} /> : null)
export const Triangle = () => <span className="tri" aria-hidden="true" />

/** Opens a letter, at the weight in view; with a proposal on, as the proposal would leave it. */
export const goToLetter = (name: string, proposal?: string) => useStore.setState({ glyph: name, mode: 'glyph', ...(proposal && { previewProposal: proposal }) })

/** The letters of a finding in their own font: large enough to know them, and at the size where they meet. Each one opens. */
export const Letters = memo(function Letters({ f, project, scope, here, size = 34, proposal }: { f: Finding; project: Project; scope: string; here?: string; size?: number; proposal?: string }) {
  const m = project.masters.find((x) => x.id === f.master), u = here ? glyphDef(here, project)?.unicode : null, hereCh = u == null ? null : String.fromCodePoint(u)
  // of many at once, the pair this letter is in, or the clearest
  const letters = f.each ? (f.each.find((x) => !!hereCh && x.letters.includes(hereCh)) ?? f.each[0]).letters : f.letters
  if (!letters?.length || !m) return null
  // as the judge sees them: without the skin, and kerned by hand only
  const font = fontAt(`${scope}-${f.id.replace(/\W/g, '_')}-${m.id}`, { ...bare(project), kerning: { ...project.kerning, auto: false } }, m.location)
  return (
    <span className="pair">
      <span className="pair-big">
        {letters.map((t) => {
          const name = [...t].length === 1 ? font.cmap.get(t) : undefined, line = <TextLine font={font} text={t} size={letters.join('').length > 3 ? size * 0.7 : size} inlineDefs label={t} />
          return name && name !== here ? <button key={t} onClick={() => goToLetter(name, proposal)} title={`Ir a «${name}»`} aria-label={`Ir a «${name}»`}>{line}</button> : <span key={t}>{line}</span>
        })}
      </span>
      {f.size && letters.length > 1 && (
        <span className="pair-small" title={`A ${f.size} px, donde más se nota`}>
          {letters.map((t) => <TextLine key={t} font={font} text={t} size={f.size!} inlineDefs label={`${t} a ${f.size} px`} />)}
        </span>
      )}
    </span>
  )
})

/** What wanting it covers: a notice about many letters is wanted for all of them. */
export const wantHint = (x: Finding | Check) => !('kind' in x) ? 'Deja de avisar. Queda en «Lo quieres así»; vuelve si aparece en otra letra' : `Deja de avisar${x.each ? ` de ${x.each.length} casos a la vez, no solo de esta letra` : ''}. Queda en Release, por si cambias de idea; vuelve solo si empeora`

/** What the changes are compared with, always in sight, and the one gesture to change it. */
export const Against = () => {
  const reference = useJudge((s) => s.reference), about = useJudge((s) => s.about)
  if (about === 'proposal') return <span className="against">Si aceptas la propuesta</span>
  if (!reference) return null
  return (
    <span className="against">
      <span title={`Los avisos comparan la fuente con cómo estaba entonces. ${sayReference(reference)}`}>{sayReference(reference)}</span>
      {reference.pinned && <button className="btn sm ghost" onClick={() => void unpinReference()} title="Volver a comparar con cómo estaba al abrirla">Soltar</button>}
      <button className="btn sm ghost" onClick={() => void pinReference()} title="Comparar desde ahora: la fuente como está pasa a ser el punto de comparación, también cuando vuelvas a abrirla">Fijar ahora</button>
    </span>
  )
}

export const Failed = () => <span className="judge-failed" role="status">No se pudo comparar: no sabemos si algo empeoró. <button className="btn sm" onClick={retry}>Reintentar</button></span>

/** What the change did to the letter in hand: one notice at a time, the worst first. Beside its neighbours, so the canvas never moves. */
export const LetterNote = () => {
  const name = useStore((s) => s.glyph), project = useJudged(), status = useJudge((s) => s.status), about = useJudge((s) => s.about), readOnlyView = about === 'proposal'
  const { worse, kept, better } = useFindings(), [seen, setSeen] = useState('')
  const u = glyphDef(name, project)?.unicode, ch = u == null ? null : String.fromCodePoint(u)
  const mine = useMemo(() => [...worse, ...better, ...kept].filter((f) => speaksOf(f, name, ch)), [worse, better, kept, name, ch])
  useEffect(() => setSeen(''), [name])
  if (status === 'error') return <aside className="note"><Failed /></aside>
  // the one in view stays in view when it goes quiet or the list changes round it
  const at = Math.max(0, mine.findIndex((f) => f.id === seen)), f = mine[at], go = (by: number) => setSeen(mine[(at + by + mine.length) % mine.length].id)
  if (!f) return null
  const quiet = kept.includes(f), bad = worse.includes(f)
  return (
    <aside className="note" aria-label={`Avisos de «${name}»`} aria-busy={status === 'busy'} data-tone={bad ? 'worse' : 'calm'}>
      <Letters f={f} project={project} scope="nota" here={name} />
      <div className="note-b">
        <Against />
        <p title={f.text}>{bad && <Triangle />}{f.text}</p>
        <div className="note-a">
          {quiet && !readOnlyView && <span className="muted">Lo quieres así.</span>}
          {(bad || quiet) && canAccept(f) && !readOnlyView && <button className="btn sm" onClick={() => (setSeen(f.id), quiet ? watchIt(f) : wantIt(f))} title={quiet ? 'Vuelve a la lista de avisos' : wantHint(f)}>{quiet ? 'Volver a avisar' : 'Lo quiero así'}</button>}
          {mine.length > 1 && (
            <span className="pager">
              <button className="btn sm ghost" onClick={() => go(-1)} aria-label="Aviso anterior">‹</button>
              <span className="tnum" aria-live="polite">{at + 1} de {mine.length}</span>
              <button className="btn sm ghost" onClick={() => go(1)} aria-label="Aviso siguiente">›</button>
            </span>
          )}
        </div>
      </div>
    </aside>
  )
}

/** In the list's header: how many letters got worse, and only those at a click. It takes no room when there is nothing to say. */
export const NoticeCount = ({ only, onOnly }: { only: boolean; onOnly: (on: boolean) => void }) => {
  const { worse } = useFindings(), marked = useMarked(), status = useJudge((s) => s.status), reference = useJudge((s) => s.reference), work = useJudge((s) => s.about === 'work'), n = marked.size
  useEffect(() => { if (only && !n) onOnly(false) }, [only, n]) // eslint-disable-line react-hooks/exhaustive-deps
  if (status === 'error') return <button className="btn sm" onClick={retry} title="No se pudo comparar con cómo estaba: no sabemos si algo empeoró. Clic para reintentar">Sin comparar</button>
  if (!worse.length) return null
  const since = !work ? '' : reference ? ` ${sayReference(reference)}.` : ''
  if (!n) return <button className="btn sm notices" onClick={() => (work ? useStore.getState().setMode('release') : useStore.setState({ agentOpen: true }))} title={`${worse[0].text}${since} Ver en ${work ? 'Release' : 'la propuesta'}`} aria-label={`${worse.length} avisos de la familia. Ver en ${work ? 'Release' : 'la propuesta'}`}><Triangle />{worse.length}</button>
  return <button className="btn sm notices" aria-pressed={only} onClick={() => onOnly(!only)} title={`${n === 1 ? 'Una letra empeoró' : `${n} letras empeoraron`} ${work ? 'con los cambios' : 'con la propuesta'}.${since} ${only ? 'Ver todas' : 'Ver solo esas'}`} aria-label={`${n} con aviso. ${only ? 'Ver todas las letras' : 'Ver solo esas'}`}><Triangle />{n}</button>
}

const SHOWN = 3
/** What a proposal makes worse and better, before accepting it. Always one line at least, so the buttons below do not move under the hand. */
export const Effects = ({ answer, project, proposal }: { answer: Answer<Finding[]> | null; project: Project; proposal: string }) => {
  const [all, setAll] = useState(false)
  if (!answer) return null
  if (answer.status === 'busy') return <div className="effects" aria-busy="true" aria-label="Comparando con la fuente de ahora"><span className="skel" style={{ width: '62%', height: 12 }} /></div>
  if (answer.status === 'error') return <div className="effects"><Failed /></div>
  const { worse, better, kept } = sort(answer.value, project), list = [...worse, ...better], shown = all ? list : list.slice(0, Math.max(SHOWN, Math.min(worse.length, 2 * SHOWN)))
  if (!list.length) return <div className="effects muted">{kept.length ? 'Solo empeora lo que ya quieres así.' : 'Comparada con la fuente de ahora: ningún aviso.'}</div>
  return (
    <ul className="effects" aria-label="Qué empeora y qué mejora">
      {shown.map((f) => (
        <li key={f.id} data-tone={f.change}>
          <Letters f={f} project={project} scope={`prop-${proposal}`} proposal={proposal} size={24} />
          <span>{f.change === 'worse' ? <><Triangle /><span className="sr-only">Empeora: </span></> : <span className="sr-only">Mejora: </span>}{f.text}</span>
        </li>
      ))}
      {list.length > shown.length && <li><button className="btn sm ghost" onClick={() => setAll(true)}>Ver {list.length - shown.length} más</button></li>}
    </ul>
  )
}
