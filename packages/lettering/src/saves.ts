import type { Refusal } from './refusals'

/**
 * Why a save of a history cannot be given or used, as the answer says it: `{ error, code, data }`, with 422, or 404 for one that is `lost`. `data` is all that the sentence is made from.
 *   - `damaged`: no document in it. `lost`: the history lists it, and its file is not there. `unreadable`: the lab has no permission.
 *   - `newer`: `needs` is what it asks for that this lab does not have. `unclear`: `field` is what does not fit, and `reason` says why when the lab can tell, in English.
 * `proposal`: a proposal asks for this very revision, so there is no other to choose.
 */
export type SaveTrouble = { rev: number; file: string; proposal?: true } & ({ family: string } | { piece: string }) & (
  | { kind: 'damaged' | 'lost' | 'unreadable' }
  | { kind: 'newer'; needs: string }
  | { kind: 'unclear'; field: string; reason?: string }
)
export type SaveRefusal = Refusal & { code: 'save-unopenable'; data: SaveTrouble }

const reason = (t: SaveTrouble, which: string): string => {
  const place = `«${t.file}», dentro de la carpeta de proyectos`, copy = t.proposal ? `Repón una copia de seguridad de ${place}.` : `Prueba con otra revisión, o repón una copia de seguridad de ${place}.`
  switch (t.kind) {
    case 'damaged': return `La ${which} está dañada y no se puede abrir. No se ha cambiado nada. ${copy}`
    case 'lost': return `Falta el archivo de la ${which}, aunque su historial la nombra. No se ha cambiado nada. ${copy}`
    case 'unreadable': return `El laboratorio no tiene permiso para leer la ${which}. No se ha cambiado nada: da permiso de lectura a ${place}, y a su carpeta, y vuelve a intentarlo.`
    case 'newer': return `La ${which} ${t.needs}. No se ha cambiado nada: actualiza el laboratorio para abrirla.`
    case 'unclear': return `Este laboratorio no entiende la ${which}: no le encaja «${t.field}». No se ha cambiado nada: prueba a actualizar el laboratorio.`
  }
}
/** `whose`: the typeface or the piece, as the lab calls it. */
export const refuseSave = (data: SaveTrouble, whose: string): SaveRefusal =>
  ({ error: `${reason(data, `revisión ${data.rev} de ${whose}`)}${data.proposal ? ' Si no se puede arreglar, rechaza la propuesta.' : ''}`, code: 'save-unopenable', data })
