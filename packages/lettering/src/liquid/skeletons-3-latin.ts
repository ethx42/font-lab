/** Edition 3, the rest of Latin Core: accented letters composed from their parts, and the signs. Built from what edition 3 already draws. */
import { type Key, type LiquidSkel, S, type StrokeDef } from './skeletons'

type Set3 = Record<string, LiquidSkel[]>
const FREE = { free: true } as const
const tips = { a: 'tail', la: 0.05, b: 'tail', lb: 0.06, ...FREE } as const

export const move = (s: StrokeDef, dx: number, dy = 0): StrokeDef => ({ ...s, keys: s.keys.map(([x, y, r]) => [x + dx, y + dy, r]) })
const scale = (sk: LiquidSkel, k: number, dy = 0): LiquidSkel => ({
  ...sk,
  adv: sk.adv * k,
  strokes: sk.strokes.map((s) => ({ ...s, la: s.la && s.la * k, lb: s.lb && s.lb * k, keys: s.keys.map(([x, y, r]): Key => [x * k, y * k + dy, r * (k + 0.12)]) })),
})
const beside = (a: LiquidSkel, b: LiquidSkel, overlap = 0): LiquidSkel => ({ ...a, adv: a.adv + b.adv - overlap, strokes: [...a.strokes, ...b.strokes.map((s) => move(s, a.adv - overlap))] })
const plus = (sk: LiquidSkel, ...strokes: StrokeDef[]): LiquidSkel => ({ ...sk, strokes: [...sk.strokes, ...strokes] })
const sign = (adv: number, ...strokes: StrokeDef[]): LiquidSkel => ({ adv, strokes, apart: true })
const line = (x0: number, y0: number, x1: number, y1: number, r = 1.5): StrokeDef => S([[x0, y0, 0.45], [(x0 + x1) / 2, (y0 + y1) / 2 - 15, r], [x1, y1, 0.45]], tips)
const ring = (x: number, y: number, q: number, r = 1): StrokeDef => S([[x, y - q, 1.1 * r], [x - q * 0.8, y, 1.5 * r], [x, y + q, 1.0 * r], [x + q * 0.8, y, 0.7 * r]], { closed: true })
const mirrored = (sk: LiquidSkel): LiquidSkel => ({ ...sk, strokes: sk.strokes.map((s) => ({ ...s, ca: s.ca && -s.ca, cb: s.cb && -s.cb, keys: s.keys.map(([x, y, r]) => [sk.adv - x, y, r]) })) })

/** Combining marks, centred on x = 0 over (or under) a letter of x-height. Acute, tilde, dieresis and dot come from the Spanish set. */
const marks = (acute: StrokeDef[], tilde: StrokeDef[], dieresis: StrokeDef[], dot: (x: number, y: number) => StrokeDef, comma: (x: number, y: number) => StrokeDef): Record<string, StrokeDef[]> => ({
  '\u0300': [S([[70, -1190, 0.5], [0, -1300, 1.9], [-120, -1450, 0.5]], { a: 'tail', la: 0.05, ca: 0.3, b: 'tail', lb: 0.12, cb: -0.4, ...FREE })],
  '\u0301': acute,
  '\u0302': [S([[-210, -1190, 0.4], [-60, -1350, 1.4], [10, -1430, 1.1], [80, -1340, 1.4], [220, -1190, 0.4]], tips)],
  '\u0303': tilde,
  '\u0308': dieresis,
  '\u030a': [ring(0, -1340, 120)],
  '\u0327': [S([[10, -10, 0.6], [-20, 110, 0.8], [80, 210, 1.6], [-90, 330, 0.45]], { a: 'join', b: 'tail', lb: 0.06, ...FREE })],
  '\u030b': [move(acute[0], -110), move(acute[0], 110)],
  '\u030c': [S([[-210, -1430, 0.4], [-60, -1270, 1.4], [10, -1200, 1.1], [80, -1270, 1.4], [220, -1440, 0.4]], tips)],
  '\u0304': [line(-220, -1270, 230, -1310, 1.4)],
  '\u0306': [S([[-200, -1430, 0.45], [-90, -1270, 1.3], [60, -1250, 1.5], [210, -1440, 0.45]], tips)],
  '\u0328': [S([[60, -20, 0.6], [-10, 110, 1.4], [60, 220, 1.2], [190, 200, 0.4]], { a: 'join', b: 'tail', lb: 0.06, cb: 0.5, ...FREE })],
  '\u0307': [dot(0, -1230)],
  '\u0326': [move(comma(0, 0), 0, 170)],
})

const ACCENTED = 'àâãäåçèêëìîïòôõöùûýÿšžāăąćĉċčďēĕėęěĝğġģĥĩīĭįĵķĺļľńņňōŏőŕŗřśŝşţťũūŭůűųŵŷźżșț'
/** Slovak and Czech write these carons as a comma at the shoulder. */
const SHOULDER = new Set(['ď', 'ť', 'ľ'])

export const latin = (base: Set3, parts: { acute: StrokeDef[]; tilde: StrokeDef[]; dieresis: StrokeDef[]; drop: (x: number, y: number) => StrokeDef; comma: (x: number, y: number) => StrokeDef; undotted: (sk: LiquidSkel) => LiquidSkel }): Set3 => {
  const { drop, comma, undotted } = parts, MARKS = marks(parts.acute, parts.tilde, parts.dieresis, drop, comma)
  const accent = (ch: string): LiquidSkel[] => {
    const [letter, ...combining] = [...ch.normalize('NFD')]
    return base[letter].map((sk) => {
      const top = !['\u0327', '\u0328', '\u0326'].includes(combining[0])
      const body = top && (letter === 'i' || letter === 'j') ? undotted(sk) : sk
      if (SHOULDER.has(ch)) return { ...plus(body, move(comma(0, 0), body.adv + 60, -1180)), adv: body.adv + 120 }
      if (ch === 'ģ') return plus(body, move(comma(0, 0), body.adv * 0.55, -1330))
      const high = Math.min(...body.strokes.flatMap((s) => s.keys.map(([, y]) => y)))
      const lift = top && high < -1150 ? high + 1080 : 0
      const at = combining[0] === '\u0328' ? 0.8 : letter === 'i' || letter === 'j' ? 0.6 : 0.52
      return plus(body, ...combining.flatMap((m) => MARKS[m]).map((s) => move(s, body.adv * at + (lift ? 60 : 0), lift)))
    })
  }
  const one = (ch: string) => base[ch][0]
  const loose = (m: StrokeDef[]): LiquidSkel => sign(480, ...m.map((s) => move(s.a === 'join' ? { ...s, a: 'tail', la: 0.05 } : s, 240)))
  const small = (ch: string, dy = -620): LiquidSkel => ({ ...scale(one(ch), 0.5, dy), apart: true })
  const slash = line(0, 100, 330, -1180, 1.4)
  const fraction = (a: string, b: string): LiquidSkel => {
    const n = small(a), d = small(b, 0)
    return { ...plus(n, move(slash, n.adv - 40), ...d.strokes.map((s) => move(s, n.adv + 220))), adv: n.adv + 220 + d.adv, apart: true }
  }
  const bracket = sign(360, S([[320, -1290, 0.45], [120, -1270, 1.2], [110, -540, 1.8], [100, 160, 1.2], [310, 190, 0.45]], tips))
  const brace = sign(400, S([[360, -1330, 0.4], [190, -1230, 1.4], [210, -760, 1.3], [60, -560, 0.6], [200, -380, 1.3], [160, 120, 1.4], [330, 230, 0.4]], tips))
  const less = sign(560, S([[490, -780, 0.45], [270, -610, 1.4], [70, -470, 1.2], [280, -330, 1.4], [500, -170, 0.45]], tips))
  const single = sign(300, S([[240, -760, 0.45], [120, -560, 1.5], [50, -440, 1.0], [130, -320, 1.5], [260, -130, 0.45]], tips))
  const bar = (y: number, x0: number, x1: number) => line(x0, y, x1, y - 40, 1.4)
  const encircled = (ch: string, k: number): LiquidSkel => {
    const inner = scale(one(ch), k, -590 + 500 * k)
    return sign(1180, ring(590, -590, 560, 0.8), ...inner.strokes.map((s) => move(s, 590 - inner.adv / 2)))
  }
  return {
    ...Object.fromEntries([...ACCENTED].map((ch) => [ch, accent(ch)])),
    'i\u0307': base.i,
    ı: base.i.map(undotted),
    ȷ: base.j.map(undotted),
    æ: [beside(one('a'), one('e'), 130)],
    œ: [beside(one('o'), one('e'), 90)],
    ĳ: [beside(one('i'), one('j'), 60)],
    ø: base.o.map((sk) => plus(sk, line(60, 90, 730, -1120, 1.2))),
    đ: base.d.map((sk) => plus(sk, bar(-1150, 440, 960))),
    ħ: base.h.map((sk) => plus(sk, bar(-1150, 30, 560))),
    ŧ: base.t.map((sk) => plus(sk, bar(-480, 20, 470))),
    ł: base.l.map((sk) => plus(sk, line(20, -430, 480, -700, 1.4))),
    ŀ: base.l.map((sk) => ({ ...plus(sk, drop(sk.adv + 60, -520)), adv: sk.adv + 160 })),
    ĸ: base.k.map((sk) => ({ ...sk, strokes: sk.strokes.map((s) => ({ ...s, keys: s.keys.map(([x, y, r]): Key => [x, Math.max(y, -1000 + (y + 1000) * 0.1), r]) })) })),
    ŋ: [plus(one('n'), S([[610, -120, 0.7], [600, 160, 1.6], [430, 330, 1.0], [270, 250, 2.0]], { a: 'join', b: 'drop' }))],
    ß: [{ adv: 740, strokes: [S([[90, 60, 0.5], [170, -420, 1.8], [220, -1000, 1.2], [420, -1290, 1.4], [600, -1100, 1.9], [440, -760, 0.7], [620, -480, 1.5], [620, -160, 2.1], [400, -10, 1.3], [290, -130, 1.8]], { a: 'tail', la: 0.1, b: 'drop' })] }],
    þ: [{ adv: 760, strokes: [S([[330, -1380, 0.4], [250, -900, 1.7], [170, -200, 1.4], [90, 380, 0.4]], { a: 'tail', la: 0.08, b: 'tail', lb: 0.1, ...FREE }), S([[210, -640, 0.4], [420, -930, 1.2], [670, -700, 2.2], [640, -260, 1.6], [420, -10, 1.7], [180, -170, 0.4]], { a: 'join', b: 'join' })] }],
    ð: [{ adv: 740, strokes: [S([[420, -620, 1.0], [160, -520, 2.0], [100, -200, 1.6], [360, -10, 1.9], [630, -230, 1.3], [600, -700, 1.6], [400, -1080, 1.0], [220, -1260, 0.4]], { a: 'join', b: 'tail', lb: 0.1 }), line(250, -950, 640, -1210, 1.2)] }],
    ſ: [{ adv: 420, strokes: [S([[90, 80, 0.45], [170, -420, 1.7], [220, -1000, 1.4], [370, -1290, 1.0], [540, -1180, 2.1]], { a: 'tail', la: 0.12, b: 'drop' })] }],
    ƒ: [{ adv: 560, strokes: [S([[-20, 270, 1.9], [110, 360, 0.7], [230, 40, 1.5], [310, -700, 1.6], [430, -1220, 0.9], [610, -1160, 2.0]], { a: 'drop', b: 'drop' }), bar(-740, 90, 540)] }],
    µ: [plus(one('u'), S([[130, -200, 1.2], [90, 120, 1.5], [40, 400, 0.4]], { a: 'join', b: 'tail', lb: 0.1, ...FREE }))],
    '#': [sign(760, line(180, 40, 330, -1180), line(430, 40, 580, -1180), line(60, -370, 700, -430), line(110, -760, 740, -820))],
    $: [plus({ ...one('s'), apart: true }, line(one('s').adv * 0.42, 170, one('s').adv * 0.62, -1190, 1.1))],
    '¢': [plus({ ...one('c'), apart: true }, line(290, 150, 430, -1150, 1.1))],
    '€': [plus({ ...one('c'), apart: true }, bar(-620, -60, 480), bar(-380, -80, 440))],
    '£': [sign(740, S([[640, -960, 2.1], [560, -1170, 0.6], [340, -1080, 1.6], [330, -640, 1.7], [280, -200, 1.0], [90, -30, 0.8], [380, -60, 1.8], [700, -120, 0.45]], { a: 'drop', b: 'tail', lb: 0.14, cb: 0.6 }), bar(-560, 110, 580))],
    '¥': [sign(740, S([[70, -1180, 0.45], [220, -860, 1.7], [370, -600, 0.8]], { ...tips, b: 'join' }), S([[720, -1210, 0.45], [500, -780, 1.4], [350, -420, 1.8], [290, 40, 0.45]], tips), bar(-480, 110, 620), bar(-260, 90, 580))],
    '¤': [sign(700, ring(350, -520, 220), line(60, -230, 190, -350, 1), line(510, -690, 650, -820, 1), line(80, -820, 200, -690, 1), line(510, -350, 640, -220, 1))],
    '<': [less],
    '>': [mirrored(less)],
    '‹': [single],
    '›': [mirrored(single)],
    '[': [bracket],
    ']': [mirrored(bracket)],
    '{': [brace],
    '}': [mirrored(brace)],
    '\\': [sign(460, line(60, -1180, 400, 120))],
    '|': [sign(260, line(120, 230, 140, -1330, 1.4))],
    '¦': [sign(260, line(120, 220, 130, -420, 1.4), line(130, -680, 140, -1320, 1.4))],
    _: [sign(700, line(20, 170, 680, 150, 1.4))],
    '@': [sign(1240, ...scale(one('a'), 0.62, -260).strokes.map((s) => move(s, 380)), S([[850, -330, 0.8], [1010, -260, 1.1], [1130, -620, 1.2], [900, -1120, 1.3], [480, -1120, 1.4], [100, -640, 1.7], [260, -60, 1.5], [640, 90, 1.4], [980, -10, 0.45]], { a: 'join', b: 'tail', lb: 0.1 }))],
    '§': [sign(620, S([[540, -1060, 2.0], [400, -1230, 0.8], [180, -1060, 1.6], [360, -760, 1.5], [540, -480, 1.6], [330, -300, 0.8]], { a: 'drop', b: 'join' }), S([[90, 40, 2.0], [230, 210, 0.8], [450, 40, 1.6], [270, -260, 1.5], [90, -540, 1.6], [300, -740, 0.8]], { a: 'drop', b: 'join' }))],
    '¶': [sign(700, S([[430, -640, 0.6], [180, -680, 2.4], [150, -1020, 2.4], [420, -1180, 1.2], [650, -1190, 0.45]], { a: 'join', b: 'tail', lb: 0.06 }), line(420, 200, 450, -1180), line(570, 200, 600, -1190))],
    '©': [encircled('c', 0.5)],
    '®': [encircled('r', 0.5)],
    '™': [{ ...beside(small('t', -640), small('m', -640)), apart: true }],
    ª: [plus(small('a', -640), line(20, -500, 380, -530, 1.1))],
    º: [plus(small('o', -640), line(20, -500, 380, -530, 1.1))],
    '¹': [small('1')],
    '²': [small('2')],
    '³': [small('3')],
    '¼': [fraction('1', '4')],
    '½': [fraction('1', '2')],
    '¾': [fraction('3', '4')],
    '⁄': [sign(400, move(slash, 30))],
    '‰': [plus({ ...one('%'), adv: one('%').adv + 330 }, move(ring(700, -190, 180), 320))],
    '°': [sign(400, ring(200, -1050, 150))],
    '·': [sign(260, drop(120, -470))],
    '•': [sign(420, S([[200, -600, 2.6], [90, -470, 2.8], [210, -350, 2.8], [320, -480, 2.6]], { closed: true }), S([[120, -470, 2.6], [290, -480, 2.6]], { a: 'drop', b: 'drop' }))],
    '−': [sign(580, bar(-460, 70, 510))],
    '±': [plus(one('+'), bar(-60, 70, 510))],
    '×': [sign(560, line(90, -230, 470, -740), line(100, -720, 460, -240))],
    '÷': [sign(580, bar(-460, 70, 510), drop(290, -200), drop(310, -720))],
    '¬': [sign(600, S([[70, -560, 0.45], [300, -600, 1.5], [510, -610, 1.0], [490, -280, 0.45]], tips))],
    '^': [sign(520, S([[70, -760, 0.45], [220, -1050, 1.4], [280, -1180, 1.0], [340, -1050, 1.4], [460, -760, 0.45]], tips))],
    '~': [sign(660, S([[60, -390, 0.45], [190, -560, 1.6], [330, -470, 1.0], [470, -390, 1.6], [600, -560, 0.45]], tips))],
    '†': [sign(520, line(230, 180, 270, -1240, 1.7), bar(-820, 60, 460))],
    '‡': [sign(520, line(230, 180, 270, -1240, 1.7), bar(-820, 60, 460), bar(-250, 40, 440))],
    '‚': [sign(280, comma(150, -80))],
    '„': [sign(460, comma(150, -80), comma(340, -80))],
    '`': [loose(MARKS['\u0300'])],
    '´': [loose(MARKS['\u0301'])],
    'ˆ': [loose(MARKS['\u0302'])],
    '˜': [loose(MARKS['\u0303'])],
    '¨': [loose(MARKS['\u0308'])],
    '¯': [loose(MARKS['\u0304'])],
    '˘': [loose(MARKS['\u0306'])],
    '˙': [loose(MARKS['\u0307'])],
    '˚': [loose(MARKS['\u030a'])],
    '˝': [loose(MARKS['\u030b'])],
    'ˇ': [loose(MARKS['\u030c'])],
    '¸': [loose(MARKS['\u0327'])],
    '˛': [loose(MARKS['\u0328'])],
  }
}
