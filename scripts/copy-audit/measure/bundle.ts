import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const WEB = join(import.meta.dir, '../../../apps/web')
type Size = { raw: number; gzip: number; brotli: number }
export type Bundle = { files: ({ file: string; name: string; when: 'eager' | 'lazy' } & Size)[]; totals: Record<'eagerJs' | 'eagerCss' | 'eagerAll' | 'allJs', Size> }

const sizeOf = (data: Buffer): Size => ({ raw: data.length, gzip: gzipSync(data, { level: 9 }).length, brotli: brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length })
const add = (sizes: Size[]) => sizes.reduce((a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip, brotli: a.brotli + b.brotli }), { raw: 0, gzip: 0, brotli: 0 })

/** Builds the dashboard into a temp folder. Eager: the HTML, what it links, and every static import from there; the rest is lazy. */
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
    const sized = files.map((file) => ({ file, name: file.replace(/-[\w-]{8}(?=\.\w+$)/, ''), when: eager.has(file) ? ('eager' as const) : ('lazy' as const), ...sizeOf(read(file)) }))
    const total = (keep: (f: (typeof sized)[number]) => boolean) => add(sized.filter(keep))
    const js = (f: { file: string }) => extname(f.file) === '.js'
    return {
      files: sized,
      totals: { eagerJs: total((f) => f.when === 'eager' && js(f)), eagerCss: total((f) => f.when === 'eager' && extname(f.file) === '.css'), eagerAll: total((f) => f.when === 'eager'), allJs: total(js) },
    }
  } finally {
    rmSync(dist, { recursive: true, force: true })
  }
}
