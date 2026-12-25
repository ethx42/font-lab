/** How many of the dashboard's texts are read when a module loads, outside any function: bun module-scope.ts <inventory.json> */
import { parseSync } from '../product/apps/web/node_modules/vite/dist/node/index.js'
const rows = (await Bun.file(process.argv[2]).json()).filter((r: any) => r.package === 'web' && /\.tsx?$/.test(r.file)), by = Object.groupBy(rows, (r: any) => r.file) as Record<string, any[]>
let inside = 0, outside = 0, lost = 0; const files: Record<string, number> = {}
for (const [f, rs] of Object.entries(by)) {
  const code = await Bun.file(`product/${f}`).text(), { program } = parseSync(f, code), starts = [0]; for (let i = 0; i < code.length; i++) if (code[i] === '\n') starts.push(i + 1)
  for (const r of rs) { const at = starts[r.line - 1] + r.col - 1; let depth = 0, found = false
    const walk = (n: any) => { if (n.start > at || n.end <= at) return; found = true; if (/Function|MethodDefinition/.test(n.type)) depth++; for (const v of Object.values(n)) for (const c of Array.isArray(v) ? v : [v]) if (c && typeof (c as any).start === 'number' && (c as any).type) walk(c) }
    walk(program); if (!found) lost++; else if (depth) inside++; else { outside++; files[f] = (files[f] ?? 0) + 1 } }
}
console.log({ inside, outside, lost, files: Object.entries(files).sort((a, b) => b[1] - a[1]).slice(0, 12) })
