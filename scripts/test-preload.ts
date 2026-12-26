/**
 * Loaded by `bun run test` before the tests of each file.
 *
 * On Windows, Bun 1.3.10 never fails a test that waits for a promise that does not settle, when the file has no timer of its own: the
 * process stays, and the run with it. The timer of the time limit does not keep the event loop alive, and libuv runs no timer of a loop
 * that nothing keeps alive; other systems run the timers on every turn. At the tag bun-v1.3.10, see src/bun.js/api/Timer.zig
 * (ensureUVTimer) and src/bun.js/event_loop.zig (autoTick). One timer of ours keeps the loop alive, and the limit fires. The same hang
 * is reported, on 1.3.14, in oven-sh/bun#32056.
 */
if (process.platform === 'win32') setInterval(() => {}, 1000)
