/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { conflictText } from './proposals'

test('the notice says that it is another version, and counts nothing when it has nothing to count', () => {
  const remote = { ...newProject('a', 'Otra'), rev: 5 }, c = (reason: '409' | 'remote', here: number, n: number) => conflictText({ remote, reason, author: 'agente' }, here, n)
  expect([c('409', 5, 2), c('remote', 6, 1), c('409', 5, 0)]).toEqual([
    'El laboratorio tiene ahora otra versión de esta tipografía (revisión 5), que no viene de la que tenías aquí: 2 diferencias.',
    'El laboratorio tiene ahora otra versión de esta tipografía (revisión 5), que no viene de la que tenías aquí: 1 diferencia.',
    'El laboratorio tiene ahora otra versión de esta tipografía (revisión 5), que no viene de la que tenías aquí.',
  ])
  expect([c('409', 4, 1), c('409', 4, 0), c('remote', 4, 2), c('remote', 4, 0)]).toEqual([
    'El servidor tiene una versión más nueva (rev 5) que no incluye tus últimos cambios. 1 diferencia con tu copia.',
    'El servidor tiene una versión más nueva (rev 5) que no incluye tus últimos cambios.',
    'agente guardó la rev 5 mientras editabas. 2 diferencias con tu copia.',
    'agente guardó la rev 5 mientras editabas.',
  ])
})
