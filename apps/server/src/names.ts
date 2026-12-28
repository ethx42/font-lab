import { readdir } from 'node:fs/promises'
import { HttpError } from './errors'

/** The names in a folder that decides what gets written. Only a folder that is not there is an empty one: when it cannot be read, for
 * whatever reason and however briefly, what it holds is not known, and `refusal` is the answer. */
export const namesIn = (folder: string, refusal: string) =>
  readdir(folder).catch((e: NodeJS.ErrnoException) => {
    if (e.code === 'ENOENT') return [] as string[]
    console.error(`[font-lab] ${folder}: ${e.message}`)
    throw new HttpError(503, refusal, { code: 'unreadable', again: !['EACCES', 'EPERM'].includes(e.code ?? '') })
  })
