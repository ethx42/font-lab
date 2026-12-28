import { expect, test } from 'bun:test'
import { CAPTION_LIMIT, LiquidCaptionSchema, typedCaption } from './liquid/style'
import { LIMITS, newComposition, parseComposition, typedText } from './schema'

const a = (n: number) => 'a'.repeat(n)
// joined with U+200D, which no text of a piece holds: it is three people there, and they stay together
const FAMILY = '👨\u200d👩\u200d👧', PEOPLE = '👨👩👧', FLAG = '🇨🇴', ACCENTED = 'e\u0301'

/** What each field of text keeps of what is typed; the piece must take it. */
const text = (typed: string) => {
  const got = typedText(typed).text
  parseComposition({ ...newComposition('rotulo', 'nasqa'), text: got })
  return got
}
const line = (typed: string) => {
  const got = typedCaption(typed)
  LiquidCaptionSchema.parse({ lead: got.text, lines: [got.text, ''] })
  return got
}

test('plain letters are cut at the limit, and under it are what was typed', () => {
  expect([text(a(55)), text('nasqa'), line(a(55)), line('Nº 7')]).toEqual([a(LIMITS.text), 'nasqa', { text: a(CAPTION_LIMIT), cut: true }, { text: 'Nº 7', cut: false }])
})

test('what a person reads as one character is kept whole or left out whole', () => {
  expect([text(a(39) + ACCENTED), text(a(38) + ACCENTED), text(a(39) + FLAG), text(a(38) + FLAG), text(a(38) + FAMILY), text(a(37) + FAMILY)])
    .toEqual([a(39), a(38) + ACCENTED, a(39), a(38) + FLAG, a(38), a(37) + PEOPLE])
  expect([line(a(47) + ACCENTED), line(a(45) + FLAG), line(a(43) + FAMILY), line(a(42) + FAMILY)])
    .toEqual([{ text: a(47), cut: true }, { text: a(45), cut: true }, { text: a(43), cut: true }, { text: a(42) + PEOPLE, cut: false }])
})

test('nothing after what was left out comes in', () => {
  expect([text(a(39) + FLAG + 'b'), line(a(47) + '😀b')]).toEqual([a(39), { text: a(47), cut: true }])
})

test('where the browser cannot tell the characters apart, they are cut by code point, and never in the middle of one', () => {
  const { Segmenter } = Intl
  Object.assign(Intl, { Segmenter: undefined })
  try {
    expect([text(a(39) + FLAG), line(a(47) + '😀'), text(a(55))]).toEqual([a(39) + '🇨', { text: a(47), cut: true }, a(40)])
  } finally {
    Object.assign(Intl, { Segmenter })
  }
})
