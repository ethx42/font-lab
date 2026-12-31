// A throwaway lab (API + dashboard) over a temp projects folder, so audit scripts never touch a real one.
import { existsSync, mkdirSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { erase } from '../../../apps/server/src/disk'

// the lab that runs is the one beside this file, not that of the folder a command was started in
const REPO = join(import.meta.dir, '../../..')
const WEB = join(REPO, 'apps/web')

export type Lab = {
  api: string
  web: string
  projectsDir: string
  stop: () => Promise<void>
  /** Ends what `bun run dev` runs, as closing its terminal does. */
  pause: () => Promise<void>
  /** Starts it again over the same folder. The dashboard may come first, and find no lab. */
  resume: (what?: 'web') => Promise<void>
}

/** The folders of what this process starts, for whoever writes them down: told before the program that uses them starts. */
export const folders = { all: new Set<string>(), added: () => {} }
/** A child in its own process group: `kill` takes its children too, and nothing outlives this process. */
export const spawnTree = (cmd: string[], opts: { cwd?: string; env?: Record<string, string | undefined>; tempDirs?: string[] } = {}) => {
  const windows = process.platform === 'win32', fresh = (opts.tempDirs ?? []).filter((d) => !folders.all.has(d))
  fresh.forEach((d) => folders.all.add(d))
  if (fresh.length) folders.added()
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
    for (const dir of opts.tempDirs ?? []) rmSync(dir, { recursive: true, force: true })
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
  let served = true
  const pause = async () => {
    served = false
    await Promise.all(children.splice(0).map((child) => child.kill()))
  }
  // paused, no child is left to take the folder along
  const sweep = () => rmSync(root, { recursive: true, force: true })
  process.on('exit', sweep)
  const stop = async () => {
    await pause()
    await erase(root)
    process.off('exit', sweep)
  }

  const env = {
    ...process.env,
    HOST: '127.0.0.1',
    PORT: String(apiPort),
    FONTLAB_PROJECTS_DIR: projectsDir,
    FONTLAB_CORS: `${web},http://localhost:${webPort}`,
    FONTLAB_READONLY: readonly ? '1' : '0',
    // the walks set their scenes with auto mode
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
  let deadline = Date.now() + (mode === 'preview' ? 180_000 : 60_000)
  const fail = (why: string) => new Error(`Lab did not start: ${why}\n${children.map((child) => child.output()).join('\n--\n')}`)

  const until = async (done: () => Promise<boolean> | boolean, what: string) => {
    while (!(await done())) {
      if (children.some((child) => child.proc.exitCode !== null || child.proc.signalCode !== null)) throw fail(`a process exited while waiting for ${what}`)
      if (Date.now() > deadline) throw fail(`timed out waiting for ${what}`)
      await Bun.sleep(100)
    }
  }

  const listen = ['--host', '127.0.0.1', '--port', String(webPort), '--strictPort']
  const openApi = async () => {
    // it reads no arguments: the folder is there to tell whose it is
    run(['apps/server/src/index.ts', root], REPO)
    await until(async () => (await answers(`${api}/api/projects`)) === 200, 'the API')
  }
  const openWeb = async () => {
    if (mode === 'none') return
    if (mode === 'preview') vite('preview', '--outDir', dist, ...listen)
    else vite(...listen)
    await until(async () => (await answers(web)) === 200, 'the dashboard')
  }
  const resume = async (what?: 'web') => {
    deadline = Date.now() + 60_000
    if (!what) await openApi()
    if (!served) await openWeb()
    served = true
  }

  try {
    mkdirSync(projectsDir)
    if (seed === 'samples') copySamples(projectsDir)
    await openApi()
    if (mode === 'preview') {
      const build = vite('build', '--outDir', dist, '--emptyOutDir')
      const timer = setTimeout(() => void build.kill(), deadline - Date.now())
      const code = await build.proc.exited
      clearTimeout(timer)
      if (code !== 0) throw fail(`vite build exited with ${code}`)
      await build.kill()
      children.splice(children.indexOf(build), 1)
    }
    await openWeb()
  } catch (error) {
    await stop()
    throw error
  }

  return { api, web, projectsDir, stop, pause, resume }
}
