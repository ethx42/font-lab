import { isGiven, type Given } from './given'
export type MadeOn<T> = { readonly is: 'given'; readonly by: Given<T> } | { readonly is: 'named'; readonly rev: number; readonly mark: string } | { readonly is: 'unsaid'; readonly rev: number } | { readonly is: 'new' }
export type Choice = { readonly reason: 'remote' | '409'; readonly author?: string }
export type Newer<T> = { readonly remote: Given<T>; readonly choice: Choice | null }
export type Place<T> = { readonly madeOn: MadeOn<T>; readonly newer: Newer<T> | null }
export type Out<T> = { readonly id: string; readonly sent: T; readonly from: MadeOn<T>; readonly step: 'sent' | 'deciding' }
export const revOf = <T>(m: MadeOn<T>) => (m.is === 'given' ? m.by.rev : m.is === 'new' ? 0 : m.rev)
export const basisOf = <T>(m: MadeOn<T>) => (m.is === 'given' ? m.by.mark : m.is === 'named' ? m.mark : m.is === 'unsaid' ? undefined : null)
export const known = <T>(p: Place<T>): Given<T> | null => p.newer?.remote ?? (p.madeOn.is === 'given' ? p.madeOn.by : null)
const sameBasis = <T>(a: MadeOn<T>, b: MadeOn<T>) => revOf(a) === revOf(b) && basisOf(a) === basisOf(b)
/** What is here when a document comes: `id` of the document on screen, its work, and whether a drag is in hand. */
export type Here<T> = { readonly id: string; readonly work: T; readonly dirty: boolean; readonly drag: boolean; readonly place: Place<T>; readonly out: Out<T> | null }
export type Landing<T> =
  | { as: 'opened'; id: string; leaving?: T }
  | { as: 'took'; instead?: T }
  | { as: 'back' }
  | { as: 'same' } | { as: 'base' } | { as: 'mine' } | { as: 'heard' }
  | { as: 'offered'; choice: Choice }
  | { as: 'wentIn'; out: Out<T> }
export type Ruling<T> = { say: 'stale' | 'held' | 'busy' } | { say: 'landed'; place: Place<T>; dirty: boolean; out: Out<T> | null }
const on = <T>(by: Given<T>): Place<T> => ({ madeOn: { is: 'given', by }, newer: null })
export const decide = <T>(here: Here<T>, by: Given<T>, still: boolean, how: Landing<T>): Ruling<T> => {
  if (!isGiven(by)) throw new Error('not a document of the lab')
  const { place, out, dirty } = here, inHand = dirty || here.drag, landed = (p: Place<T>, d: boolean, o = out): Ruling<T> => ({ say: 'landed', place: p, dirty: d, out: o })
  if (how.as === 'wentIn') {
    const ended = out === how.out ? null : out
    if (here.id !== how.out.id) return landed(place, dirty, ended)
    if (!sameBasis(place.madeOn, how.out.from)) return landed({ ...place, newer: { remote: by, choice: place.newer?.choice ?? null } }, dirty, ended)
    return landed({ madeOn: { is: 'given', by }, newer: place.newer }, here.work !== how.out.sent, ended)
  }
  if (!still) return { say: 'stale' }
  const busy = !!out && out.id === here.id && out.step === 'sent'
  switch (how.as) {
    case 'opened':
      if (busy && how.id === here.id) return { say: 'busy' }
      return inHand && !(how.leaving === here.work && !here.drag) ? { say: 'held' } : landed(on(by), false)
    case 'took':
      if (busy) return { say: 'busy' }
      return inHand && !(how.instead === here.work && !here.drag) ? { say: 'held' } : landed(on(by), false)
    case 'same': return busy ? { say: 'busy' } : landed(on(by), false)
    case 'base': return busy ? { say: 'busy' } : landed(on(by), dirty)
    case 'back': return place.madeOn.is === 'given' && place.madeOn.by === by ? landed(place, !!out && out.id === here.id) : { say: 'stale' }
    case 'mine': return landed(on(by), true)
    case 'heard': return landed({ ...place, newer: { remote: by, choice: place.newer?.choice ?? null } }, dirty)
    case 'offered': return place.madeOn.is === 'given' && by.mark && by.mark === place.madeOn.by.mark ? landed({ ...place, newer: null }, dirty) : landed({ ...place, newer: { remote: by, choice: how.choice } }, dirty)
  }
}
