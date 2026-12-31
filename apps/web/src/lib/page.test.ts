/// <reference types="bun" />
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import * as judge from './judge'
import * as lettering from './lettering'
import { startPage } from './page'
import * as persistence from './persistence'
import * as preview from './preview'

let done: string[] = []
const parts = [[persistence, 'startPersistence'], [lettering, 'startLetteringAutosave'], [preview, 'startPreview'], [judge, 'startJudge']] as const
const spies: { mockRestore: () => void }[] = []
const stub = (failing: { start?: string; stop?: string } = {}) => {
  for (const [from, name] of parts) spies.push(spyOn(from as never, name as never).mockImplementation((() => {
    if (failing.start === name) throw new Error(name)
    done.push(name)
    return () => { done.push(`stop ${name}`); if (failing.stop === name) throw new Error(name) }
  }) as never))
  spies.push(spyOn(persistence, 'applyUrlToStore').mockImplementation(() => {}), spyOn(persistence, 'boot').mockImplementation(async () => void done.push('boot')), spyOn(console, 'error').mockImplementation((...said) => void done.push(`told ${(said[1] as Error).message}`)))
}
beforeEach(() => { done = [] })
afterEach(() => { for (const spy of spies.splice(0)) spy.mockRestore() })

test('a stop that throws is told, and keeps none of the others from running', () => {
  stub({ stop: 'startPersistence' })
  const stop = startPage()
  done = []
  stop()
  expect(done).toEqual(['stop startPersistence', 'told startPersistence', 'stop startLetteringAutosave', 'stop startPreview', 'stop startJudge'])
})

for (const start of ['startPersistence', 'startLetteringAutosave']) test(`the page does not open when what saves cannot start: ${start}`, () => {
  stub({ start })
  expect(startPage).toThrow(start)
  expect(done).toEqual(start === 'startPersistence' ? [] : ['startPersistence', 'stop startPersistence'])
})

test('the page opens without what does not save, and that is told', () => {
  stub({ start: 'startPreview' })
  startPage()
  expect(done).toEqual(['startPersistence', 'startLetteringAutosave', 'told startPreview', 'startJudge', 'boot'])
})
