import { memo, useEffect, useState } from 'react'
import * as Ic from './Icons'

export const decimals = (step = 1) => (step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step) - 1e-9)))
export const fmtNum = (v: number, step = 1) => (Number.isFinite(v) ? v.toFixed(decimals(step)) : '—')

type Props = {
  id: string
  label: string
  hint?: string
  value: number
  min: number
  max: number
  step: number
  /** slider extent beyond min/max ("experimental" zone) */
  lo?: number
  hi?: number
  base?: number
  agent?: number
  modified?: boolean
  onChange: (v: number, transient: boolean) => void
  onCommit: () => void
  onReset?: () => void
  resetTitle?: string
  extra?: React.ReactNode
  /** why the param has no effect here: the row is disabled and shows this instead of the hint */
  inactive?: string
}

export const ParamRow = memo(function ParamRow({ id, label, hint, value, min, max, step, lo = min, hi = max, base, agent, modified, onChange, onCommit, onReset, resetTitle, extra, inactive }: Props) {
  const [text, setText] = useState(fmtNum(value, step))
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    if (!editing) setText(fmtNum(value, step))
  }, [value, step, editing])
  const exp = value < min - 1e-9 || value > max + 1e-9
  const pct = (v: number) => `${((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100}%`
  // a param this project's masters lack (an organic knob in a sans) has no value: its disabled slider rests at the start
  const at = Number.isFinite(value) ? value : lo
  const commitText = () => {
    setEditing(false)
    const v = parseFloat(text.replace(',', '.'))
    if (Number.isFinite(v) && Math.abs(v - value) > 1e-12) {
      onChange(v, false)
    } else setText(fmtNum(value, step))
  }
  const nudge = (dir: number, big: boolean) => onChange(+(value + dir * step * (big ? 10 : 1)).toFixed(6), true)
  return (
    <div className={`prow${inactive ? ' na' : ''}`}>
      <label className="plabel" htmlFor={id} title={hint}>
        {modified && <span className="dot cyan" title="Modificado respecto a la última versión guardada" />}
        {label}
        {exp && <span className="exp-tag">experimental</span>}
      </label>
      <input
        id={`${id}-value`}
        className={`field num${exp ? ' exp' : ''}`}
        aria-label={`${label} valor`}
        disabled={!!inactive}
        value={text}
        onFocus={(e) => (setEditing(true), e.target.select())}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => (commitText(), onCommit())}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          if (e.key === 'Escape') (setText(fmtNum(value, step)), setEditing(false), (e.target as HTMLInputElement).blur())
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            setEditing(false)
            nudge(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey)
          }
        }}
        onKeyUp={(e) => (e.key === 'ArrowUp' || e.key === 'ArrowDown') && onCommit()}
      />
      <button className="reset" data-on={!!onReset && !!modified && !inactive} onClick={onReset} title={resetTitle ?? 'Restablecer'} aria-label={`Restablecer ${label}`} tabIndex={onReset && modified ? 0 : -1}>
        <Ic.Reset />
      </button>
      <div className="slider">
        <div className="track">
          <div className="fill" style={{ left: 0, width: pct(at) }} />
          {lo < min && <div className="exp" style={{ left: 0, width: pct(min) }} />}
          {hi > max && <div className="exp" style={{ left: pct(max), right: 0 }} />}
        </div>
        {base !== undefined && Math.abs(base - value) > 1e-9 && <div className="base" style={{ left: pct(base) }} title={`Guardado: ${fmtNum(base, step)}`} />}
        {agent !== undefined && Math.abs(agent - value) > 1e-9 && <div className="ag" style={{ left: pct(agent) }} title={`Propuesta: ${fmtNum(agent, step)}`} />}
        <input
          id={id}
          type="range"
          min={lo}
          max={hi}
          step={step}
          value={Math.min(hi, Math.max(lo, at))}
          disabled={!!inactive}
          onChange={(e) => onChange(+e.target.value, true)}
          onPointerUp={onCommit}
          onPointerCancel={onCommit}
          onKeyUp={onCommit}
          onBlur={onCommit}
          aria-valuetext={`${fmtNum(value, step)}${exp ? ' (experimental)' : ''}`}
        />
        <div className={`knob${exp ? ' exp' : ''}`} style={{ left: pct(at) }} />
      </div>
      {inactive ? <div className="hint na-note">{inactive}</div> : hint && <div className="hint">{hint}</div>}
      {extra}
    </div>
  )
})
