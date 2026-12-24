import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import type { Plugin, UserConfig } from 'vite'

const shared = fileURLToPath(new URL('.', import.meta.url))
/**
 * The script that picks the language before anything loads. It repeats `chosen` in locale.ts, sets <html lang>, and asks for the
 * language's chunk at once (`modulepreload`) instead of waiting for the entry to ask for it.
 */
const boot = (): Plugin => ({
  name: 'boot-locale',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) => {
      // with what the chunk itself imports, or that would be one more round trip
      const chunks = (l: string) => Object.values(bundle ?? {}).flatMap((c) => (c.type === 'chunk' && c.name === `locale-${l}` ? [c.fileName, ...c.imports.filter((i) => { const d = bundle![i]; return d?.type === 'chunk' && !d.isEntry })] : [])).map((f) => `/${f}`)
      const files = Object.fromEntries(['en', 'es'].flatMap((l) => (chunks(l).length ? [[l, chunks(l)]] : [])))
      const script = `(()=>{let l=localStorage.getItem('locale');const k=x=>x==='en'||x==='es';if(!k(l))l=navigator.languages.map(x=>x.split('-')[0]).find(k)||'en';document.documentElement.lang=l;for(const f of ${JSON.stringify(process.env.NO_PRELOAD === '1' ? {} : files)}[l]||[]){const e=document.createElement('link');e.rel='modulepreload';e.href=f;document.head.append(e)}})()`
      return html.replace('<!--boot-->', `<script>${script}</script>`)
    },
  },
})
export const config = (dir: string, more: UserConfig = {}): UserConfig => ({
  root: dir,
  ...more,
  plugins: [react(), boot(), ...(more.plugins ?? [])],
  resolve: { alias: { '#i18n': `${dir}/src/i18n.ts` } },
  server: { fs: { allow: [`${shared}/..`] } },
  build: { reportCompressedSize: false, manifest: true, emptyOutDir: true, outDir: process.env.OUT ?? 'dist', ...more.build },
})
