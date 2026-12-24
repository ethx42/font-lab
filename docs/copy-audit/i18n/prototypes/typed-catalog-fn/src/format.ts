type Forms = { one: string; other: string; zero?: string; two?: string; few?: string; many?: string }
const forms = (locale: string) => {
  const rules = new Intl.PluralRules(locale), numbers = new Intl.NumberFormat(locale)
  return { num: (n: number) => numbers.format(n), plural: (n: number, f: Forms) => f[rules.select(n)] ?? f.other }
}
export const { num: numEn, plural: pluralEn } = /* @__PURE__ */ forms('en')
export const { num: numEs, plural: pluralEs } = /* @__PURE__ */ forms('es')
export const pick = <K extends string>(k: K, of: Record<K, string>) => of[k]
