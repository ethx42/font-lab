/** Every message of the source: text where it has text, a function of the same variables where it has one. */
export type Translation<E> = { readonly [K in keyof E]: E[K] extends (v: infer V) => string ? (v: V) => string : string }
