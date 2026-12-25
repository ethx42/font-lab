/** What a person reads in the files the dashboard hands out. */
import type { State, Walk } from './driver'

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim()
const plain = (s: string) => tidy(s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))
const NAMES: Record<number, string> = { 0: 'copyright', 1: 'family', 2: 'subfamily', 3: 'unique id', 4: 'full name', 5: 'version', 6: 'postscript', 7: 'trademark', 8: 'manufacturer', 9: 'designer', 10: 'description', 11: 'vendor url', 12: 'designer url', 13: 'license', 14: 'license url', 16: 'typographic family', 17: 'typographic subfamily', 25: 'variations prefix' }

/** The Windows names of a TrueType file. */
export const nameTable = (file: ArrayBuffer): { id: number; text: string }[] => {
  const v = new DataView(file), tables = v.getUint16(4)
  const at = Array.from({ length: tables }, (_, i) => 12 + i * 16).find((o) => v.getUint32(o) === 0x6e616d65)
  if (at === undefined) return []
  const name = v.getUint32(at + 8), strings = name + v.getUint16(name + 4)
  return Array.from({ length: v.getUint16(name + 2) }, (_, i) => name + 6 + i * 12).filter((r) => v.getUint16(r) === 3).map((r) => {
    const from = strings + v.getUint16(r + 10)
    return { id: v.getUint16(r + 6), text: Array.from({ length: v.getUint16(r + 8) / 2 }, (_, k) => String.fromCharCode(v.getUint16(from + k * 2))).join('') }
  })
}

const READ: Record<string, (body: ArrayBuffer) => { where: string; text: string }[]> = {
  html: (b) => { const s = new TextDecoder().decode(b); return [{ where: 'title', text: s.match(/<title>([^<]*)/)?.[1] ?? '' }, ...[...s.replace(/^[\s\S]*?<body[^>]*>/, '').matchAll(/<(\w+)[^>]*>([^<]+)/g)].map(([, where, text]) => ({ where, text }))] },
  css: (b) => { const s = new TextDecoder().decode(b); return [...[...s.matchAll(/\/\*([\s\S]*?)\*\//g)].map(([, text]) => ({ where: 'comment', text })), ...[...s.matchAll(/font-family:\s*([^;]+)/g)].map(([, text]) => ({ where: 'font-family', text: text.replace(/["']/g, '') }))] },
  svg: (b) => [...new TextDecoder().decode(b).matchAll(/<(title|desc|text|tspan)[^>]*>([^<]+)/g)].map(([, where, text]) => ({ where, text })),
  pdf: (b) => [...new TextDecoder('latin1').decode(b).matchAll(/\/(Title|Author|Subject|Keywords|Creator|Producer)\s*\(((?:\\.|[^\\)])*)\)/g)].map(([, where, text]) => ({ where, text })),
  ttf: (b) => nameTable(b).map(({ id, text }) => ({ where: NAMES[id] ?? 'axis or style', text })),
}
const read = (w: Walk, kind: string, body: ArrayBuffer) => {
  const found = READ[kind]?.(body) ?? []
  for (const { where, text } of found) if (tidy(text)) w.note({ text: plain(text), channel: `export:${kind === 'ttf' ? 'name-table' : kind}`, where })
  return found.length
}
const fetched = async (url: string, init?: RequestInit) => { const r = await fetch(url, init); if (!r.ok) throw new Error(`${url.replace(/^.*?\/\/[^/]+/, '')} ${r.status}`); return r.arrayBuffer() }

export const exports: State[] = [
  {
    id: 'exports', lab: 'samples', fresh: true, description: 'Every file the dashboard hands out, read: specimen, CSS, the names inside the fonts, SVG and PDF of a piece', how: 'a family with its italic and a skinned one are released through the API and their files read from the folder of the lab; needs the Python pipeline', timeout: 600_000,
    run: async (w) => {
      const { id } = await w.project('Walk Export'); await w.api('POST', `/api/projects/${id}/italic`)
      const skinned = await w.project('Walk Export Skin'); await w.tool(skinned.id, 'set_skin', { id: 'cortes', rationale: 'Walk rationale' }, 'auto')
      for (const p of [id, skinned.id]) await w.step(`release ${p}`, async () => {
        const { files } = await Promise.race([w.api<{ files: { name: string; url: string }[] }>('POST', `/api/projects/${p}/release`), Bun.sleep(100_000).then(() => { throw new Error('no release in 100 s') })])
        for (const f of files) { const kind = f.name.split('.').pop()!; w.note({ text: f.name, channel: 'export:file-name', where: kind }); if (READ[kind]) await w.step(f.name, async () => { if (!read(w, kind, await Bun.file(`${w.lab.projectsDir}/${p}/build/${f.name}`).arrayBuffer())) throw new Error('nothing to read') }) }
      })
      for (const [p, name] of [['espina', ''], ['demo', '']] as const) await w.step(`piece of ${p}`, async () => {
        const [first] = await w.api<any[]>('GET', `/api/projects/${p}/lettering`); if (!first) return
        const comp = await w.api('GET', `/api/projects/${p}/lettering/${name || first.name}`)
        for (const format of ['svg', 'pdf']) read(w, format, await fetched(`${w.lab.api}/api/projects/${p}/lettering/render`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ composition: comp, format }) }))
      })
      await w.open({ p: id, m: 'release' }); await w.settle(1500)
    },
  },
]
