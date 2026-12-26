import { join } from 'node:path'
import { newProject } from '@lab/engine'
import { saveWithHistory } from './history'

/** Gives `id` to a live project, whatever the trash holds: it is written in its place by hand, as a lab that holds those ids gives it to nobody. */
export const takeId = async (root: string, id: string) => {
  const project = newProject(id, 'Otra')
  await saveWithHistory(join(root, id, 'history'), { rev: project.rev, author: 'designer', message: 'Created', at: project.updatedAt }, { project }, { path: join(root, id, 'project.json'), data: project })
}
