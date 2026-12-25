/**
 * A plural that asks each language for its own forms, and for no other. Not used by the page: `tsc` checks the cases below, and
 * `check-plurals.ts` that the lists are those of `Intl.PluralRules`, which types cannot know.
 */
export const FORMS = {
  en: ['one', 'other'],
  es: ['one', 'many', 'other'],
  pl: ['one', 'few', 'many', 'other'],
  ja: ['other'],
} as const satisfies Record<string, readonly Intl.LDMLPluralRule[]>
export type PluralIn<L extends keyof typeof FORMS> = { readonly [F in (typeof FORMS)[L][number]]: string }

export const right: PluralIn<'es'> = { one: 'Una pieza', many: '{count} de piezas', other: '{count} piezas' }
// @ts-expect-error Spanish without `many`
export const spanish: PluralIn<'es'> = { one: 'Una pieza', other: '{count} piezas' }
// @ts-expect-error English has no `many`
export const english: PluralIn<'en'> = { one: 'A piece', many: '{count} pieces', other: '{count} pieces' }
// @ts-expect-error Polish without `few`
export const polish: PluralIn<'pl'> = { one: 'x', many: 'x', other: 'x' }
export const japanese: PluralIn<'ja'> = { other: 'x' }
