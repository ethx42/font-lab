import { agents } from './agents'
import type { State } from './driver'
import { edges } from './edges'
import { exports } from './exports'
import { font } from './font'
import { lettering } from './lettering'
import { projects } from './projects'
import { shell } from './shell'

export const STATES: State[] = [...shell, ...projects, ...font, ...agents, ...lettering, ...exports, ...edges]
