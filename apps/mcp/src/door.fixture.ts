/** The process of `startDoor`: a gate that says its address, and a line for each answer it cuts. */
import { startGate } from './mcp.fixture'

const [to, only] = process.argv.slice(2), gate = Object.assign(startGate(to), { fault: 'cut', only: new RegExp(only), onCut: () => console.log('cut') })
console.log(gate.url)
