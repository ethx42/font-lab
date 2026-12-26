/**
 * Loaded before the tests of each file by `bun run test`, and by the test that runs test files itself (PRELOAD of test-limits.ts).
 *
 * On Windows, Bun 1.3.10 never fails a test that waits for a promise that does not settle, when the file has no timer of its own: the
 * process stays, and the run with it. The timer of the time limit does not keep the event loop alive, and libuv runs no timer of a loop
 * that nothing keeps alive; other systems run the timers on every turn. At the tag bun-v1.3.10, see src/bun.js/api/Timer.zig
 * (ensureUVTimer) and src/bun.js/event_loop.zig (autoTick). One timer of ours keeps the loop alive, and the limit fires. The same hang
 * is reported, on 1.3.14, in oven-sh/bun#32056, closed there as a duplicate of #19130.
 *
 * Delete this file, PRELOAD and each `--preload` of it once scripts/test-runner.test.ts passes on Windows without it (with a newer Bun). Only the
 * Windows run of CI notices that it is gone: on Linux and macOS it does nothing and everything passes without it, which does not make it unused.
 */
if (process.platform === 'win32') setInterval(() => {}, 1000)
