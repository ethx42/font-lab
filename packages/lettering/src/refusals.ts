/** Why a proposal for a piece was not accepted: the server refuses with it, and the dashboard says it when it only opens the piece. */
export const ACCEPT_OUTDATED = 'La pieza cambió desde la última vez que la viste, así que la propuesta no se aceptó. Mira cómo está ahora y acéptala otra vez si todavía te sirve.'

/**
 * What happened, of every failure of the lab (5xx) whose words are for the designer: `{ error, code, again }`. Server, dashboard and MCP server read it here.
 * The value says whether the same request, sent again with nobody doing anything, can help and does no harm. Only when nothing had changed: `failure` sees to that.
 * `case`: the code does not tell, and whoever makes the failure says it.
 * A failure without a code (a disk that broke in the middle of a write, or what nobody foresaw) says nothing about it. So `again` is not the only reason to send again: for one of those, whoever sent the request keeps its own rule, as the dashboard does with a save.
 */
export const FAILURES = {
  /** The disk has no room, or the user has used up theirs. Somebody has to make some. */
  'disk-full': false,
  /** The disk did not let the lab write or read there. What another program has open is let go sooner or later; a permission has to be given by somebody. */
  'disk-refused': 'case',
  /** Some of what was asked is there. Done again, that part would be done twice. */
  'saved-in-part': false,
  /** The proposal is in the document, and its note is not. There is nothing to repeat. */
  'applied-not-noted': false,
  /** Out of the trash for good, with files left on the disk. The entry is not there any more, so the same request is another one by now. */
  'erased-in-part': false,
  /** What decides the answer could not be read. A disk that was away comes back; a permission has to be given by somebody. */
  unreadable: 'case',
  /** Another lab, or other work, has what this needs, and will let it go. */
  busy: true,
  /** A release or a QA broke, and there is no new result. A compiler that died starts anew; one that answered with an error gives it again for the same font. */
  'work-failed': 'case',
  /** The work took all the time it may. It would hold the compiler as long again, most likely for nothing. */
  'timed-out': false,
  /** The work was cut, and its process may still be there: another would work beside it. */
  'still-running': false,
  /** The lab lacks a program or a key. Somebody has to put it there. */
  'not-set-up': false,
} as const satisfies Record<string, boolean | 'case'>
export type FailureCode = keyof typeof FAILURES
type ByCase = { [C in FailureCode]: (typeof FAILURES)[C] extends 'case' ? C : never }[FailureCode]
/** A code, and with one that does not tell by itself, whether to send the same again. */
export type What = Exclude<FailureCode, ByCase> | { code: ByCase; again: boolean }
/** `code` is open for whoever reads: a newer lab may name what this one does not know, and its `error` and `again` are enough to do the right thing. */
export type Failure = { error: string; code: FailureCode | (string & {}); again: boolean }
/** `changed`: something had changed before it failed, so the same request is another one by now. */
export const failure = (error: string, what: What, changed: boolean): Failure => {
  const { code, again } = typeof what === 'string' ? { code: what, again: FAILURES[what] } : what
  return { error, code, again: again && !changed }
}
/** What the lab would not do (4xx), said for a program: `data` is what its sentence is made from. It has no `again`: the same request is refused again until something changes. */
export type Refusal = { error: string; code: string; data: Record<string, unknown> }
/** The refusal in an answer of the lab, whatever its code; undefined when it has none. */
export const refusalOf = (body: unknown): Refusal | undefined => {
  const { error, code, data } = (body ?? {}) as Partial<Refusal>
  return typeof error === 'string' && typeof code === 'string' && data && typeof data === 'object' && !Array.isArray(data) ? { error, code, data } : undefined
}
/** The failure in an answer of the lab, whatever its code; undefined when it is not one. */
export const failureOf = (body: unknown): Failure | undefined => {
  const { error, code, again } = (body ?? {}) as Partial<Failure>
  return typeof error === 'string' && typeof again === 'boolean' && typeof code === 'string' ? { error, code, again } : undefined
}
