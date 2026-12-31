import { askRepair, SHUT, wayOf, type Broken } from '../lib/damaged'

/** What cannot be opened, each with its way back or its reason. */
export const BrokenList = ({ all }: { all: Broken[] }) => all.length > 0 && (
  <ul className="trash-list" aria-label="No se pueden abrir">{all.map((b) => (
    <li key={`${b.project}/${b.piece ?? ''}`}>
      <span className="grow" title={b.label}>{b.label} <span className="shut">{SHUT}</span></span>
      <button type="button" className="btn sm" aria-label={`${wayOf(b.trouble)} «${b.label}»`} onClick={() => askRepair(b)}>{wayOf(b.trouble)}</button>
    </li>
  ))}</ul>
)
