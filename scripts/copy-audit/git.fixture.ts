/** The environment of a test that starts git. */
import { join } from 'node:path'

/**
 * A git hook sets GIT_DIR, GIT_INDEX_FILE and more, and git then writes where they say, not in the folder it is started in: a test would
 * commit into the repository of the hook. So a test starts git, and whatever starts git, with no variable of git's at all, whichever git
 * has, and with no configuration of the person's. `dir` is the test's own folder.
 */
export const gitEnv = (dir: string, from: Record<string, string | undefined> = process.env) => ({
  ...Object.fromEntries(Object.entries(from).filter(([name]) => !/^GIT_/i.test(name))),
  GIT_CONFIG_GLOBAL: join(dir, 'none'), GIT_CONFIG_NOSYSTEM: '1',
})
