// A throwaway lab (API + dashboard) over a temp projects folder, so audit scripts never touch a real one.
import { existsSync, mkdirSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

// the lab that runs is the one beside this file, not that of the folder a command was started in
const REPO = join(import.meta.dir, '../../..')
const WEB = join(REPO, 'apps/web')

export type Lab = { api: string; web: string; projectsDir: string; stop: () => Promise<void> }

/** A child in its own process group: `kill` takes its children too, and nothing outlives this process. */
export const spawnTree = (cmd: string[], opts: { cwd?: string; env?: Record<string, string | undefined>; tempDirs?: string[] } = {}) => {
  const windows = process.platform === 'win32'
  const proc = Bun.spawn(cmd, { cwd: opts.cwd, env: opts.env, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe', detached: !windows })
  let output = ''
  for (const stream of [proc.stdout, proc.stderr])
    void (async () => {
      const decoder = new TextDecoder()
      for await (const chunk of stream) output = (output + decoder.decode(chunk, { stream: true })).slice(-20_000)
    })().catch(() => {})

  const signal = (name: 'SIGTERM' | 'SIGKILL') => {
    if (windows) return void (proc.exitCode === null && Bun.spawnSync(['taskkill', '/PID', String(proc.pid), '/T', '/F']))
    try {
      process.kill(-proc.pid, name)
    } catch {}
  }
  const alive = () => {
    if (windows) return proc.exitCode === null
    try {
      return process.kill(-proc.pid, 0)
    } catch {
      return false
    }
  }
  const cleanSync = () => {
    signal('SIGKILL')
    for (const dir of opts.tempDirs ?? []) rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }
  const onSignal = () => process.exit(130)
  process.on('exit', cleanSync).once('SIGINT', onSignal).once('SIGTERM', onSignal)

  const kill = async () => {
    signal('SIGTERM')
    for (let i = 0; i < 40 && alive(); i++) await Bun.sleep(50)
    signal('SIGKILL')
    await proc.exited
    process.off('exit', cleanSync).off('SIGINT', onSignal).off('SIGTERM', onSignal)
  }

  return { proc, kill, output: () => output }
}

const answers = async (url: string) => {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(2000) })).status
  } catch {
    return 0
  }
}

const copySamples = (to: string) => {
  const { stdout, success, stderr } = Bun.spawnSync(['git', 'ls-files', '-z', 'projects'], { cwd: REPO })
  if (!success) throw new Error(`git ls-files failed: ${stderr}`)
  for (const file of stdout.toString().split('\0').filter(Boolean)) {
    const source = join(REPO, file)
    if (!existsSync(source)) continue
    const target = join(to, file.slice('projects/'.length))
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(source, target)
  }
}

export const startLab = async (
  opts: {
    apiPort?: number
    webPort?: number
    /** 'empty' starts with no folder content, but a writable server then creates its demo project "Lab Sans". */
    seed?: 'samples' | 'empty'
    readonly?: boolean
    web?: 'dev' | 'preview' | 'none'
    env?: Record<string, string>
    /** ms it has to be ready */
    limit?: number
  } = {},
): Promise<Lab> => {
  const { apiPort = 4427, webPort = 5427, seed = 'samples', readonly = false, web: mode = 'dev' } = opts
  const api = `http://127.0.0.1:${apiPort}`
  const web = `http://127.0.0.1:${webPort}`
  // a leftover lab on these ports would pass the readiness check in place of the new one
  for (const url of mode === 'none' ? [api] : [api, web])
    if (await answers(url)) throw new Error(`Something already answers on ${url}: stop it or pick another port`)

  const root = mkdtempSync(join(tmpdir(), 'fontlab-audit-'))
  const projectsDir = join(root, 'projects')
  const dist = join(root, 'dist')
  const children: ReturnType<typeof spawnTree>[] = []
  const stop = async () => {
    await Promise.all(children.map((child) => child.kill()))
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }

  const env = {
    ...process.env,
    HOST: '127.0.0.1',
    PORT: String(apiPort),
    FONTLAB_PROJECTS_DIR: projectsDir,
    FONTLAB_CORS: `${web},http://localhost:${webPort}`,
    FONTLAB_READONLY: readonly ? '1' : '0',
    FONTLAB_ALLOW_AUTO: '1',
    LAB_API: api,
    ...opts.env,
  }
  const run = (args: string[], cwd: string) => {
    const child = spawnTree([process.execPath, ...args], { cwd, env, tempDirs: [root] })
    children.push(child)
    return child
  }
  // vite 8 allows one dev server per project folder unless told otherwise, and several audit labs may run at once
  const vite = (...args: string[]) => run(['x', 'vite', ...args, '--bypass-lock'], WEB)
  const deadline = Date.now() + (opts.limit ?? (mode === 'preview' ? 180_000 : 60_000))
  const fail = (why: string) => new Error(`Lab did not start: ${why}\n${children.map((child) => child.output()).join('\n--\n')}`)

  const until = async (done: () => Promise<boolean> | boolean, what: string) => {
    while (!(await done())) {
      if (children.some((child) => child.proc.exitCode !== null || child.proc.signalCode !== null)) throw fail(`a process exited while waiting for ${what}`)
      if (Date.now() > deadline) throw fail(`timed out waiting for ${what}`)
      await Bun.sleep(100)
    }
  }

  try {
    mkdirSync(projectsDir)
    if (seed === 'samples') copySamples(projectsDir)
    run(['apps/server/src/index.ts'], REPO)
    await until(async () => (await answers(`${api}/api/projects`)) === 200, 'the API')

    const listen = ['--host', '127.0.0.1', '--port', String(webPort), '--strictPort']
    if (mode === 'preview') {
      const build = vite('build', '--outDir', dist, '--emptyOutDir')
      const timer = setTimeout(() => void build.kill(), deadline - Date.now())
      const code = await build.proc.exited
      clearTimeout(timer)
      if (code !== 0) throw fail(`vite build exited with ${code}`)
      await build.kill()
      children.splice(children.indexOf(build), 1)
      vite('preview', '--outDir', dist, ...listen)
    }
    if (mode === 'dev') vite(...listen)
    if (mode !== 'none') await until(async () => (await answers(web)) === 200, 'the dashboard')
  } catch (error) {
    await stop()
    throw error
  }

  return { api, web, projectsDir, stop }
}
