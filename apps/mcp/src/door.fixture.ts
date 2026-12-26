/** The process of `startDoor`: a gate that says its address, and ends instead of giving the first answer it has to cut. */
import { startGate } from './mcp.fixture'

const [to, only] = process.argv.slice(2), gate = Object.assign(startGate(to), { fault: 'cut', only: new RegExp(only), onCut: () => process.exit() })
console.log(gate.url)
