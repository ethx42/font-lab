/** The two bounds of the tests, of one test and of one test file, and what makes the first hold on every system. */
import { join } from 'node:path'

// 60 s: tests that share the CPU take 2 to 3 times as long as alone (12 s became 29 s on the Windows runner)
export const TEST_LIMIT_MS = 60_000
// `bun run test` stops a file after this. 600 s: the slowest file, apps/server/src/italic.test.ts, took 236 s on the Windows runner, and with
// one file held this long a run there still ends within the job's 30 minutes
export const FILE_LIMIT_S = 600
/** What a `bun test` that is given TEST_LIMIT_MS has to preload, for the limit to hold on Windows. */
export const PRELOAD = join(import.meta.dir, 'test-preload.ts')
