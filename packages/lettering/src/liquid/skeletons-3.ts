/**
 * Edition 3 = edition 2 plus coverage, the whole of Latin Core: Spanish (three marks over the letters there are), figures and signs here, the rest in
 * skeletons-3-latin.ts. The letters a–z are
 * the very same objects, so a piece that only uses them draws the same in both. Same frame and key units as skeletons.ts.
 */
import { type LiquidSkel, S, SHARD, type StrokeDef } from './skeletons'
import { SKELETONS_2 } from './skeletons-2'
import { latin, move } from './skeletons-3-latin'

/** Marks, centred on x = 0; they float clear of the letter and never bridge into the next one. */
const ACUTE: StrokeDef[] = [S([[-70, -1190, 0.5], [0, -1300, 1.9], [120, -1450, 0.5]], { a: 'tail', la: 0.05, ca: -0.3, b: 'tail', lb: 0.12, cb: 0.4, free: true })]
const TILDE: StrokeDef[] = [S([[-240, -1330, 0.4], [-140, -1450, 1.3], [0, -1400, 0.8], [130, -1340, 1.4], [240, -1480, 0.4]], { a: 'tail', la: 0.1, ca: 0.6, b: 'tail', lb: 0.12, cb: 0.6, free: true })]
const drop = (x: number, y: number, r = 2.2): StrokeDef => S([[x + 40, y - 130, 0.4], [x + 15, y - 60, 1.3], [x, y, r]], { a: 'tail', la: 0.07, ca: 0.5, b: 'drop', free: true })
const DIAERESIS: StrokeDef[] = [drop(-160, -1220), drop(150, -1240)]

/** The dot or flame of an i: everything it has above the x-height that no stroke joins. */
const undotted = (sk: LiquidSkel): LiquidSkel => ({ ...sk, strokes: sk.strokes.filter((s) => !s.keys.every(([, y]) => y < -1000)) })
const over = (letter: string, mark: StrokeDef[], at = 0.52): LiquidSkel[] =>
  SKELETONS_2[letter].map((sk) => {
    const base = letter === 'i' ? undotted(sk) : sk
    return { ...base, strokes: [...base.strokes, ...mark.map((s) => move(s, base.adv * at))] }
  })

/** A half turn: signs that open Spanish questions and exclamations are the closing ones upside down, hanging below the baseline. */
const turned = (sk: LiquidSkel): LiquidSkel => ({ ...sk, strokes: sk.strokes.map((s) => ({ ...s, keys: s.keys.map(([x, y, r]) => [sk.adv - x, -780 - y, r]) })) })
const sign = (adv: number, ...strokes: StrokeDef[]): LiquidSkel => ({ adv, strokes, apart: true })

const slash = (x: number): StrokeDef => S([[x, 120, 0.45], [x + 150, -420, 1.6], [x + 330, -1180, 0.45]], { a: 'tail', la: 0.08, b: 'tail', lb: 0.1, free: true })
const comma = (x: number, y: number): StrokeDef => S([[x, y, 2.4], [x + 30, y + 110, 1.1], [x - 60, y + 260, 0.4]], { a: 'drop', b: 'tail', lb: 0.08, cb: 0.5, free: true })
const quote = (x: number): StrokeDef => comma(x, -1130)
const dash = (w: number): LiquidSkel => sign(w + 120, S([[60, -430, 0.5], [60 + w * 0.35, -470, 1.7], [60 + w * 0.7, -440, 1.2], [60 + w, -480, 0.45]], { a: 'tail', la: 0.05, b: 'tail', lb: 0.08, cb: 0.3, free: true }))
const paren: LiquidSkel = sign(380, S([[330, -1330, 0.4], [150, -1000, 1.3], [80, -520, 2.0], [150, -60, 1.3], [320, 260, 0.4]], { a: 'tail', la: 0.08, b: 'tail', lb: 0.1, free: true }))
const chevron = (x: number): StrokeDef => S([[x + 210, -760, 0.45], [x + 90, -560, 1.5], [x + 30, -440, 1.0], [x + 100, -320, 1.5], [x + 230, -130, 0.45]], { a: 'tail', la: 0.05, b: 'tail', lb: 0.06, free: true })
const mirrored = (sk: LiquidSkel): LiquidSkel => ({ ...sk, strokes: sk.strokes.map((s) => ({ ...s, ca: s.ca && -s.ca, cb: s.cb && -s.cb, keys: s.keys.map(([x, y, r]) => [sk.adv - x, y, r]) })) })

const exclam = sign(330, S([[230, -1330, 0.45], [205, -1080, 2.2], [160, -640, 1.2], [140, -360, 0.4]], { a: 'tail', la: 0.12, ca: 0.4, b: 'tail', lb: 0.05, free: true }), drop(130, -70, 2.3))
const question = sign(680, S([[90, -960, 2.2], [150, -1180, 0.6], [360, -1300, 1.5], [590, -1120, 2.3], [530, -820, 1.4], [350, -620, 1.7], [320, -360, 0.4]], { a: 'drop', b: 'tail', lb: 0.06, free: true }), drop(300, -70, 2.3))
const guillemet = sign(520, chevron(20), chevron(230))

const CORE: Record<string, LiquidSkel[]> = {
  ...SKELETONS_2,
  á: over('a', ACUTE),
  é: over('e', ACUTE),
  í: over('i', ACUTE, 0.6),
  ó: over('o', ACUTE),
  ú: over('u', ACUTE),
  ü: over('u', DIAERESIS),
  ñ: over('n', TILDE),
  0: [{
    adv: 760,
    strokes: [
      S([[410, -1190, 1.4], [160, -1000, 2.2], [70, -580, 1.4], [150, -150, 2.0], [390, -15, 1.7], [630, -210, 0.9], [710, -640, 0.5], [630, -1040, 1.3]], { closed: true }),
      S([[250, -330, 0.35], [390, -600, 0.9], [510, -880, 0.35]], { a: 'tail', la: 0.05, b: 'tail', lb: 0.06, free: true }),
    ],
  }],
  1: [{ adv: 500, open: 260, strokes: [S([[60, -900, 0.4], [210, -1010, 0.9], [340, -1180, 1.7], [310, -760, 1.9], [270, -260, 0.9], [230, 30, 0.5]], { a: 'tail', la: 0.12, ca: 0.5, b: 'tail', ...SHARD, free: true })] }],
  2: [{ adv: 740, strokes: [S([[90, -900, 2.3], [170, -1110, 0.6], [390, -1190, 1.4], [600, -1010, 2.2], [530, -680, 1.2], [290, -330, 1.0], [80, -40, 0.7], [330, -50, 2.0], [560, -10, 1.3], [710, -130, 0.45]], { a: 'drop', b: 'tail', lb: 0.2, cb: 0.8 })] }],
  3: [{ adv: 700, strokes: [S([[90, -1040, 0.45], [310, -1190, 1.5], [570, -1060, 2.1], [530, -780, 0.9], [300, -640, 0.4], [560, -560, 1.3], [640, -280, 2.3], [440, -20, 1.6], [200, -40, 0.8], [70, -210, 2.2]], { a: 'tail', la: 0.16, ca: -0.6, b: 'drop' })] }],
  4: [{
    adv: 760,
    strokes: [
      S([[470, -1230, 0.4], [330, -880, 1.7], [90, -430, 1.3], [180, -330, 1.0], [430, -370, 1.7], [760, -400, 0.45]], { a: 'tail', la: 0.12, ca: 0.3, b: 'tail', lb: 0.14, cb: 0.4 }),
      S([[600, -760, 0.4], [560, -430, 1.9], [510, -120, 1.0], [470, 120, 0.4]], { a: 'tail', la: 0.08, b: 'tail', ...SHARD, free: true }),
    ],
  }],
  5: [{
    adv: 700,
    strokes: [
      S([[230, -1130, 1.0], [180, -860, 1.5], [150, -640, 0.6], [370, -760, 1.2], [620, -560, 2.3], [590, -210, 1.6], [370, -10, 1.5], [170, -50, 0.8], [60, -210, 2.2]], { a: 'join', b: 'drop' }),
      S([[200, -1120, 0.9], [420, -1130, 1.9], [660, -1230, 0.45]], { a: 'join', b: 'tail', lb: 0.14, cb: 0.5, free: true }),
    ],
  }],
  6: [{
    adv: 720,
    strokes: [S([[600, -1230, 0.4], [360, -1060, 1.3], [130, -700, 2.0], [80, -330, 1.7], [220, -40, 1.9], [460, -30, 1.4], [630, -270, 1.0], [540, -560, 1.5], [330, -600, 0.7], [130, -400, 0.35]], { a: 'tail', la: 0.16, ca: 0.4, b: 'join' })],
  }],
  7: [{ adv: 680, open: 60, strokes: [S([[60, -1040, 2.0], [150, -1160, 0.8], [390, -1110, 1.8], [650, -1180, 0.6], [480, -780, 1.3], [320, -360, 2.0], [250, 40, 0.45]], { a: 'drop', b: 'tail', ...SHARD, free: true })] }],
  8: [{
    adv: 720,
    strokes: [
      S([[370, -1190, 1.4], [170, -1040, 1.9], [170, -790, 1.0], [370, -650, 1.3], [570, -800, 0.8], [580, -1050, 1.5]], { closed: true }),
      S([[370, -650, 1.3], [130, -500, 1.2], [70, -250, 2.3], [230, -30, 1.7], [480, -20, 1.4], [660, -240, 1.0], [600, -510, 1.7]], { closed: true }),
    ],
  }],
  9: [{
    adv: 720,
    strokes: [S([[630, -900, 0.35], [500, -640, 1.1], [270, -600, 1.8], [90, -820, 1.7], [190, -1120, 1.3], [430, -1180, 1.5], [630, -970, 1.9], [600, -560, 1.4], [460, -200, 1.6], [240, 40, 0.45]], { a: 'join', b: 'tail', lb: 0.16, cb: -0.4, free: true })],
  }],
  '.': [sign(260, drop(120, -60, 2.4))],
  ',': [sign(280, comma(150, -80))],
  ':': [sign(280, drop(120, -60, 2.3), drop(160, -640, 2.3))],
  ';': [sign(300, comma(150, -80), drop(180, -640, 2.3))],
  '…': [sign(720, drop(110, -60, 2.2), drop(350, -60, 2.2), drop(590, -60, 2.2))],
  '!': [exclam],
  '¡': [turned(exclam)],
  '?': [question],
  '¿': [turned(question)],
  '-': [dash(300)],
  '–': [dash(480)],
  '—': [dash(760)],
  "'": [sign(240, quote(140))],
  '’': [sign(240, quote(140))],
  '‘': [turned(sign(240, comma(110, 350)))],
  '"': [sign(420, quote(140), quote(330))],
  '”': [sign(420, quote(140), quote(330))],
  '“': [turned(sign(420, comma(100, 350), comma(290, 350)))],
  '«': [guillemet],
  '»': [mirrored(guillemet)],
  '(': [paren],
  ')': [mirrored(paren)],
  '/': [sign(460, slash(60))],
  '+': [sign(580, S([[70, -470, 0.45], [280, -500, 1.5], [510, -540, 0.45]], { a: 'tail', la: 0.05, b: 'tail', lb: 0.06, free: true }), S([[320, -790, 0.45], [290, -500, 1.7], [250, -200, 0.45]], { a: 'tail', la: 0.05, b: 'tail', lb: 0.06, free: true }))],
  '=': [sign(580, ...[-620, -340].map((y) => S([[70, y, 0.45], [280, y - 30, 1.5], [510, y - 60, 0.45]], { a: 'tail', la: 0.05, b: 'tail', lb: 0.06, free: true })))],
  '*': [sign(460, ...[[-150, -90], [0, -180], [150, -90]].map(([dx, dy]) => S([[230 - dx, -1050 - dy, 0.45], [230, -1050, 1.4], [230 + dx, -1050 + dy, 0.45]], { a: 'tail', la: 0.03, b: 'tail', lb: 0.03, free: true })))],
  '%': [sign(900, slash(280), ...[[190, -920], [700, -190]].map(([x, y]) => S([[x, y - 190, 1.2], [x - 130, y, 1.7], [x, y + 170, 1.1], [x + 130, y, 0.7]], { closed: true })))],
  '&': [{
    adv: 860,
    strokes: [S([[800, -560, 0.45], [640, -230, 1.3], [370, -10, 2.1], [110, -190, 2.2], [200, -500, 1.0], [470, -780, 1.3], [500, -1080, 1.6], [320, -1180, 0.9], [230, -960, 1.5], [430, -520, 1.7], [660, -120, 1.5], [840, -40, 0.45]], { a: 'tail', la: 0.12, ca: 0.4, b: 'tail', lb: 0.2, cb: 0.7 })],
  }],
}

export const SKELETONS_3: Record<string, LiquidSkel[]> = { ...CORE, ...latin(CORE, { acute: ACUTE, tilde: TILDE, dieresis: DIAERESIS, drop, comma, undotted }) }
