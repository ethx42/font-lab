import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const WEB = join(import.meta.dir, '../../../apps/web')
type Size = { raw: number; gzip: number; brotli: number }
/** entry: the HTML and what it loads by itself. first-visit: also asked for before the dashboard is usable. lazy: the rest. */
export type Role = 'entry' | 'first-visit' | 'lazy'
type File = { file: string; name: string; role: Role } & Size
export type Bundle = {
  files: File[]
  totals: Partial<Record<'firstVisitJs' | 'firstVisitCss' | 'firstVisitAll', Size>> & Record<'eagerJs' | 'eagerCss' | 'eagerAll' | 'allJs', Size>
  /** cold production loads behind the first-visit files; `sometimes`: asked for before the marker in fewer than half of them */
  visits: { loads: number; sometimes: string[] }
}

const sizeOf = (data: Buffer): Size => ({ raw: data.length, gzip: gzipSync(data, { level: 9 }).length, brotli: brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length })
const add = (sizes: Size[]) => sizes.reduce((a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip, brotli: a.brotli + b.brotli }), { raw: 0, gzip: 0, brotli: 0 })

const totalsOf = (files: File[], visited: boolean): Bundle['totals'] => {
  const total = (keep: (f: File) => boolean) => add(files.filter(keep)), is = (f: File, ext: string) => extname(f.file) === ext
  const entry = (f: File) => f.role === 'entry', first = (f: File) => f.role !== 'lazy'
  return {
    ...(visited && { firstVisitJs: total((f) => first(f) && is(f, '.js')), firstVisitCss: total((f) => first(f) && is(f, '.css')), firstVisitAll: total(first) }),
    eagerJs: total((f) => entry(f) && is(f, '.js')), eagerCss: total((f) => entry(f) && is(f, '.css')), eagerAll: total(entry), allJs: total((f) => is(f, '.js')),
  }
}

/** Adds what the browser really asked for: one list of paths per cold production load, up to the marker. */
export const withVisits = (bundle: Bundle, visits: string[][]): Bundle => {
  if (!visits.length) return bundle
  const stray = visits.flat().find((path) => path.startsWith('assets/') && !bundle.files.some((f) => f.file === path))
  if (stray) throw new Error(`The browser asked for ${stray}, which is not in the measured build: did the source change meanwhile?`)
  const share = (f: File) => visits.filter((paths) => paths.includes(f.file)).length / visits.length
  const files = bundle.files.map((f) => ({ ...f, role: f.role === 'entry' ? f.role : share(f) >= 0.5 ? ('first-visit' as const) : ('lazy' as const) }))
  return { files, totals: totalsOf(files, true), visits: { loads: visits.length, sometimes: files.filter((f) => f.role === 'lazy' && share(f) > 0).map((f) => f.name) } }
}

/** Builds the dashboard into a temp folder. Entry: the HTML, what it links, and every static import from there. */
export const measureBundle = (): Bundle => {
  const dist = mkdtempSync(join(tmpdir(), 'fontlab-bundle-'))
  try {
    const { success, stderr } = Bun.spawnSync([process.execPath, 'x', 'vite', 'build', '--outDir', dist, '--emptyOutDir'], { cwd: WEB })
    if (!success) throw new Error(`vite build failed: ${stderr}`)
    const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(dist.length + 1).replaceAll('\\', '/')).sort()
    const read = (file: string) => readFileSync(join(dist, file))
    const html = read('index.html').toString()
    const eager = new Set(['index.html'])
    const visit = (file: string) => {
      if (eager.has(file) || !files.includes(file)) return
      eager.add(file)
      if (extname(file) !== '.js') return
      for (const { kind, path } of new Bun.Transpiler({ loader: 'js' }).scanImports(read(file)))
        if (kind === 'import-statement') visit(join(file, '..', path).replaceAll('\\', '/'))
    }
    for (const [, path] of html.matchAll(/(?:src|href)="\/([^"]+)"/g)) visit(path)
    const sized = files.map((file) => ({ file, name: file.replace(/-[\w-]{8}(?=\.\w+$)/, ''), role: eager.has(file) ? ('entry' as const) : ('lazy' as const), ...sizeOf(read(file)) }))
    return { files: sized, totals: totalsOf(sized, false), visits: { loads: 0, sometimes: [] } }
  } finally {
    rmSync(dist, { recursive: true, force: true })
  }
}
