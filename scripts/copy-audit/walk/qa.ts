import type { Walk } from './driver'

/** The words of Font Bakery are data: what the QA answers is kept beside what the page shows. */
export const listen = (w: Walk) => w.evaluate(`(() => { const real = window.fetch; window.fetch = async (...a) => { const r = await real(...a); if (/\\/qa$/.test(String(a[0]))) window.__qa = await r.clone().json(); return r } })()`)
export const overheard = async (w: Walk) => {
  const said = (x: unknown): string[] => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(said) : [])
  for (const text of said(await w.evaluate('window.__qa ?? {}'))) w.note({ text: text.replace(/\s+/g, ' ').trim(), channel: 'data:font-bakery', where: 'qa' })
}
