/**
 * A message is a string, a plural by `count`, or a choice by a named variable. `{name}` is text, `{size:number}` a number.
 * Categories every whole number below a million needs; `many` (exact millions in Spanish) may be left out and reads as `other`.
 */
export type Plural = { readonly one: string; readonly other: string; readonly zero?: string; readonly two?: string; readonly few?: string; readonly many?: string }
export type Select = { readonly by: string; readonly of: Readonly<Record<string, string>> }
export type Message = string | Plural | Select
export type Source = Readonly<Record<string, Message>>

type Slots<S extends string> = S extends `${string}{${infer N}}${infer R}` ? N | Slots<R> : never
type Named<N extends string> = { [T in N as T extends `${infer A}:number` ? A : T]: T extends `${string}:number` ? number : string }
type Flat<T> = { [K in keyof T]: T[K] } & {}
export type Vars<M> = M extends string ? Named<Slots<M>>
  : M extends { by: infer B extends string; of: infer O } ? Flat<{ [K in B]: keyof O } & Named<Slots<O[keyof O] & string>>>
  : M extends Plural ? Flat<{ count: number } & Named<Exclude<Slots<NonNullable<M[keyof M]> & string>, 'count'>>> : never

/** Every message of the source, with its shape: a missing or an extra one, or a missing plural form, does not compile. */
export type Translation<E> = { readonly [K in keyof E]: E[K] extends string ? string : E[K] extends { by: infer B; of: infer O } ? { readonly by: B; readonly of: { readonly [C in keyof O]: string } } : Plural }
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
/** The messages whose variables are not those of the source. */
export type Mismatched<E, T> = { [K in keyof E]: K extends keyof T ? (Same<Vars<E[K]>, Vars<T[K]>> extends true ? never : K) : K }[keyof E]
