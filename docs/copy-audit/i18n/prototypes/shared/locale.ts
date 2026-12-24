export const LOCALES = ['en', 'es'] as const
export type Locale = (typeof LOCALES)[number]
const known = (l: string | null | undefined): l is Locale => LOCALES.includes(l as Locale)
/** What the user chose, else the first of the browser's languages the lab speaks, else English. The script in index.html does the same before the page paints. */
export const chosen = (): Locale => {
  const stored = localStorage.getItem('locale')
  return known(stored) ? stored : (navigator.languages.map((l) => l.split('-')[0]).find(known) ?? 'en')
}
