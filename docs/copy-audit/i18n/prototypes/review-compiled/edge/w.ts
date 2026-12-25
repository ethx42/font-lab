import { check, FONT } from '../../shared/engine'
import { say } from '../src/say'
import { start, t } from '../src/runtime'
/** Codes and data for the page to say, and the same notes said here, in case a worker ever needs text. */
onmessage = async (e) => { await start(e.data); postMessage({ notes: check(FONT), own: check(FONT).map((n) => say(t, n)) }) }
