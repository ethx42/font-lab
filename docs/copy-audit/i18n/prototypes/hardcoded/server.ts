import { FONT } from '../shared/engine'
import { check } from './src/engine/check'
for (const line of check(FONT)) console.log(line)
