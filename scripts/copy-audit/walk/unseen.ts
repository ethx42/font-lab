/** Why a whole class of rows does not show in the walk. A row on its own has its reason in docs/copy-audit/browser-walk/unseen.json. */
import type { Row } from './explain'

type Class = { reason: string; is: (r: Row) => boolean }
const at = (...files: string[]) => (r: Row) => files.some((f) => r.file.endsWith(f))
const kind = (k: string) => (r: Row) => r.kind.startsWith(k)
const both = (...tests: ((r: Row) => boolean)[]) => (r: Row) => tests.every((t) => t(r))
const inside = (dir: string) => (r: Row) => r.file.startsWith(dir)

const CLASSES: Class[] = [
  { reason: 'log-only', is: kind('log') },
  { reason: 'export-only', is: (r) => r.kind === 'export' || r.package === 'pipeline' },
  { reason: 'needs-provider-key', is: at('server/src/agent.ts', 'server/src/config.ts') },
  { reason: 'needs-external-failure: a compile or drawing process that dies, hangs or is abandoned', is: at('server/src/worker.ts', 'server/src/lettering/raster.ts') },
  { reason: 'needs-external-failure: a render that carries forbidden SVG, which the lab never draws', is: at('lettering/src/sanitize.ts') },
  // GET /history is the only way out of the change messages, and `api.history` (apps/web/src/lib/api.ts) has no caller
  { reason: 'agent-only-path: the message of a change in the project history, which list_history reads and the dashboard never asks for', is: both(kind('history'), (r) => !inside('apps/web')(r) && !at('species/breeding.ts')(r)) },
  // the dashboard uses these checks as yes or no and words the reason itself (apps/web/src/lib/limits.ts)
  { reason: 'agent-only-path: refusal of a malformed request; the dashboard tells why in its own words (limits.ts)', is: both(kind('error'), at('engine/src/problems.ts', 'engine/src/drawing.ts', 'engine/src/project.ts', 'lettering/src/schema.ts', 'lettering/src/knobs.ts', 'server/src/gate.ts', 'server/src/specs.ts', 'server/src/draw.ts', 'server/src/preview.ts', 'server/src/tools.ts', 'server/src/lettering/tools.ts', 'server/src/lettering/routes.ts')) },
  // `brief` is stored with the project and get_project returns it; the dashboard only prints a brief field when a proposal changes it
  { reason: 'agent-only-path: goes into the brief of a new project, which agents read and the dashboard does not print', is: both(kind('generate'), at('lettering/src/starts.ts', 'lettering/src/osario/library.ts', 'lettering/src/menguante/library.ts', 'styles/deco/presets.ts', 'styles/organic/presets.ts', 'styles/fractura/presets.ts', 'engine/src/project.ts')) },
]
export const reasonFor = (row: Row): string | undefined => CLASSES.find((c) => c.is(row))?.reason
