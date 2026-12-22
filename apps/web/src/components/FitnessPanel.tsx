import { useEffect, useRef, useState } from 'react'
import type { Composition, Fitness, FitnessCheck, FitnessShape as Shape } from '@lab/lettering'
import type { FitnessReply } from '../lib/fitness.worker'
import { useLettering } from '../lib/lettering'
import { useBlobUrl } from '../lib/hooks'

const VERDICT: Record<Fitness['verdict'], string> = { apta: 'Apta', encargos: 'Apta con encargos', no: 'Todavía no' }
const STATUS: Record<FitnessCheck['status'], string> = { ok: 'Pasa', aviso: 'Aviso', falla: 'Falla', pendiente: 'En Release' }

const useFitness = (comp: Composition) => {
  const [reply, setReply] = useState<FitnessReply | null>(null)
  useEffect(() => {
    setReply(null)
    const worker = new Worker(new URL('../lib/fitness.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<FitnessReply>) => (setReply(data), worker.terminate())
    worker.onerror = (e) => (e.preventDefault(), setReply({ error: e.message || 'No se pudo revisar la pieza' }))
    worker.postMessage(comp)
    return () => worker.terminate()
  }, [comp])
  return reply
}

/** Silhouettes on one frame; two of them are laid over each other, so what they share shows. */
const Drawn = ({ paths, label }: { paths: Shape[]; label: string }) => {
  const x = Math.min(...paths.map((p) => p.box[0])), y = Math.min(...paths.map((p) => p.box[1]))
  const w = Math.max(...paths.map((p) => p.box[0] + p.box[2])) - x, h = Math.max(...paths.map((p) => p.box[1] + p.box[3])) - y
  return <svg viewBox={`${x} ${y} ${w} ${h}`} role="img" aria-label={label}>{paths.map((p, i) => <path key={i} d={p.d} fillRule="nonzero" />)}</svg>
}

const AsPiece = () => {
  const stage = useLettering((s) => s.stage), canvas = useLettering((s) => s.comp?.canvas), url = useBlobUrl(stage?.pixels ?? stage?.svg ?? null)
  if (!url || !stage?.letters.length || !canvas) return <span className="skel" />
  const xs = stage.letters.flatMap((l) => [l.box.x0, l.box.x1]), ys = stage.letters.flatMap((l) => [l.box.y0, l.box.y1])
  const x = Math.min(...xs), y = Math.min(...ys)
  return <svg viewBox={`${x} ${y} ${Math.max(...xs) - x} ${Math.max(...ys) - y}`} role="img" aria-label="La palabra como pieza"><image href={url} width={canvas.width} height={canvas.height} /></svg>
}

/** Whether the letters of this piece can live as a typeface, with what fails drawn. */
export const FitnessPanel = ({ comp, onClose }: { comp: Composition; onClose: () => void }) => {
  const ref = useRef<HTMLDialogElement>(null), reply = useFitness(comp)
  useEffect(() => ref.current?.showModal(), [])
  const report = reply && 'report' in reply && typeof reply.report !== 'string' ? reply.report : null
  const problem = !reply ? null : 'error' in reply ? reply.error : typeof reply.report === 'string' ? reply.report : null
  return (
    <dialog ref={ref} className="fitness" aria-label="Aptitud como tipografía" onClose={onClose} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="panel-h">
        <span className="grow">¿Puede ser una tipografía?</span>
        {report && <span className="fit-verdict" data-verdict={report.verdict}>{VERDICT[report.verdict]}</span>}
        <button className="btn sm ghost" autoFocus onClick={() => ref.current?.close()}>Cerrar</button>
      </div>
      <div className="fit-words">
        <figure><AsPiece /><figcaption>Como pieza: letras fundidas</figcaption></figure>
        <figure>{report?.word ? <Drawn paths={[report.word]} label="La palabra como fuente" /> : !reply && <span className="skel" />}<figcaption>Como fuente: letras sueltas, un solo color</figcaption></figure>
      </div>
      {problem && <p className="fit-problem" role="alert">{problem}</p>}
      <ul className="fit-checks" aria-busy={!reply}>
        {!reply && [0, 1, 2, 3, 4].map((i) => <li key={i}><span className="skel" /></li>)}
        {report?.checks.map((k) => (
          <li key={k.id} data-status={k.status}>
            <b>{STATUS[k.status]}</b>
            <div>
              <strong>{k.label}</strong>
              <p>{k.detail}</p>
              {k.fix && <p className="muted">{k.fix}</p>}
              {!!k.shapes?.length && <div className="fit-shapes">{k.shapes.map((s) => <figure key={s.label}>{!!s.paths.length && <Drawn paths={s.paths} label={s.label} />}<figcaption>{s.label}</figcaption></figure>)}</div>}
            </div>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
