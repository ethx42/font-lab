/** Why a proposal for a piece was not accepted: the server refuses with it, and the dashboard says it when it only opens the piece. */
export const ACCEPT_OUTDATED = 'La pieza cambió desde la última vez que la viste, así que la propuesta no se aceptó. Mira cómo está ahora y acéptala otra vez si todavía te sirve.'

/**
 * What happened, of every failure of the lab (5xx) whose words are for the designer: `{ error, code, again }`. Server, dashboard and MCP server read it here.
 * The value says whether the same request, sent again with nobody doing anything, can help and does no harm. Only when nothing had changed: `failure` sees to that.
 */
export const FAILURES = {
  /** The disk has no room, or the user has used up theirs. Somebody has to make some. */
  'disk-full': false,
  /** The disk did not let the lab write or read there. Somebody has to allow it; what another program had open was already waited for. */
  'disk-refused': false,
  /** Some of what was asked is there. Done again, that part would be done twice. */
  'saved-in-part': false,
  /** The proposal is in the document, and its note is not. There is nothing to repeat. */
  'applied-not-noted': false,
  /** Out of the trash for good, with files left on the disk: somebody has to let go of them, and what was held was already waited for. */
  'erased-in-part': false,
  /** What decides the answer could not be read just now. A disk that was away or a file that was held comes back. */
  unreadable: true,
  /** Another lab, or other work, has what this needs, and will let it go. */
  busy: true,
  /** The compiler or the lab broke in the middle of a release or a QA, and there is no new result. One that died starts anew, and what there was is whole. */
  'work-failed': true,
  /** The work took all the time it may. It would hold the compiler as long again, most likely for nothing. */
  'timed-out': false,
  /** The work was cut, and its process may still be there: another would work beside it. */
  'still-running': false,
  /** The lab lacks a program or a key. Somebody has to put it there. */
  'not-set-up': false,
} as const satisfies Record<string, boolean>
export type FailureCode = keyof typeof FAILURES
export type Failure = { error: string; code: FailureCode; again: boolean }
/** `changed`: something had changed before it failed, so the same request is another one by now. */
export const failure = (error: string, code: FailureCode, changed: boolean): Failure => ({ error, code, again: FAILURES[code] && !changed })
/** The failure in an answer of the lab; undefined when it is not one, or its code is of another lab. */
export const failureOf = (body: unknown): Failure | undefined => {
  const { error, code, again } = (body ?? {}) as Partial<Failure>
  return typeof error === 'string' && typeof again === 'boolean' && typeof code === 'string' && Object.hasOwn(FAILURES, code) ? { error, code, again } : undefined
}
