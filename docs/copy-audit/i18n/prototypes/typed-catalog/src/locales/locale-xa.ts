/** A made-up language, 40 % longer, to see layouts give and to spot text that is not in the catalog. One file: it reads English. */
import type { Message } from '../types'
import { messages as en } from './locale-en'

const ACCENTS: Record<string, string> = { a: 'á', e: 'ê', i: 'ï', o: 'ø', u: 'ü', n: 'ñ', c: 'ç', A: 'Á', E: 'Ê', O: 'Ø' }
const text = (s: string) => `[${s.split(/(\{[^}]*\})/).map((p, i) => (i % 2 ? p : p.replace(/[aeiouncAEO]/g, (c) => ACCENTS[c]))).join('')}${'~'.repeat(Math.max(0, Math.ceil(s.replace(/\{[^}]*\}/g, '').length * 0.4) - 2))}]`
const each = (o: object) => Object.fromEntries(Object.entries(o).map(([k, s]) => [k, text(s)]))
export const messages = Object.fromEntries(Object.entries(en as Record<string, Message>).map(([k, m]) => [k, typeof m === 'string' ? text(m) : 'by' in m ? { by: m.by, of: each(m.of) } : each(m)])) as Record<string, Message>
