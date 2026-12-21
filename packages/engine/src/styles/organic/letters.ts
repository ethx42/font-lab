import { type F, type Spec, pt } from './organism'
import { rein } from './dress'

/**
 * Letter skeletons. Conventions: verticals run bottom → top, horizontals left → right; side +1 is left of
 * travel. Exit whips follow one rule so neighbours always interlock: the upper exits leave high and fall
 * outward, the lower exits (roots) leave low and rise outward, so every gap gets an X of whips.
 */
export type Draw = (f: F) => Spec
const L = 1 as const, R = -1 as const

export const E_: Draw = (f) => {
  const h = f.ch, x1 = f.w(470), sx = f.W * 0.55
  return {
    body: [0, x1], right: 'open',
    prims: [
      // 0 stem: knuckles at the three arms, whip falls left from the top, root curls left below
      {
        pts: [pt(sx + 14, h * 0.04), pt(sx - 22, h * 0.28), pt(sx + 28, h * 0.56), pt(sx - 10, h * 0.8), pt(sx, h * 0.95)],
        nodes: [0.05, 0.28, 0.47, 0.72, 0.93], cuts: 5,
        ends: [{ len: 0.5, turns: [-0.35, -0.9, -0.9], hook: -1, tip: 'claw' }, { len: 0.75, turns: [0.45, 1.0, 1.05], hook: 1 }],
        sites: [
          { u: 0.78, side: L, ang: 40, len: 0.34, lv: 3 },
          { u: 0.3, side: L, ang: 60, len: 0.16, lv: 1 }, { u: 0.3, side: R, ang: 60, len: 0.16, lv: 1 },
          { u: 1.2, side: R, ang: 35, len: 0.3, lv: 3 },
        ],
      },
      // 1 top arm: rises, falls right into the neighbour
      {
        pts: [pt(sx, h * 0.9), pt(x1 * 0.4, h * 0.99), pt(x1 * 0.66, h * 0.95), pt(x1 * 0.88, h * 1.0)], w: 0.82, root: [true, false],
        nodes: [0.62], cuts: 2,
        ends: [null, { len: 0.8, turns: [-0.95, -0.9, -1.0], hook: 1, tip: 'fork', s: 0.6 }],
        sites: [
          { u: 0.3, side: L, ang: 50, len: 0.5, lv: 3 },
          { u: 0.7, side: L, ang: 34, len: 0.42, lv: 3, tip: 'fork' },
          { u: 0.55, side: R, ang: 55, len: 0.1, lv: 2 },
        ],
        drips: [{ u: 0.42, len: 0.3, hair: true }, { u: 0.85, len: 0.2 }],
      },
      // 2 middle arm: crown of thorns, forked end; long and fleshy, so the E never reads as a 6 or a G
      {
        pts: [pt(sx, h * 0.5), pt(x1 * 0.36, h * 0.555), pt(x1 * 0.58, h * 0.54), pt(x1 * 0.8, h * 0.5)], w: 0.86, root: [true, false],
        nodes: [0.58], cuts: 2,
        ends: [null, { len: 0.24, turns: [-0.12, -0.2, -0.15], hook: -1, tip: 'fork' }],
        sites: [
          { u: 0.58, side: L, ang: 72, len: 0.16, lv: 1 }, { u: 0.58, side: R, ang: 72, len: 0.16, lv: 1 },
          { u: 1.05, side: L, ang: 30, len: 0.22, lv: 3, tip: 'fork' },
        ],
        drips: [{ u: 0.3, len: 0.14 }],
      },
      // 3 bottom arm: runs right and its end whip drops below the baseline (the right side stays open: no bowl)
      {
        pts: [pt(sx, h * 0.06), pt(x1 * 0.36, h * -0.01), pt(x1 * 0.62, h * 0.02), pt(x1 * 0.9, h * 0.06)],
        w: 0.85, root: [true, false], nodes: [0.4], cuts: 2,
        ends: [null, { len: 0.34, turns: [-0.5, -0.8], hook: -1 }],
        sites: [
          { u: 0.55, side: R, ang: 35, len: 0.4, lv: 3, bend: -0.9 },
          { u: 0.85, side: R, ang: 45, len: 0.3, lv: 3 },
        ],
      },
    ],
    webs: [
      { a: [0, 0.93, 0.74], b: [1, 0, 0.32], sag: 0.5 },
      { a: [0, 0.5, 0.66], b: [2, 0, 0.36], sag: 0.48 },
      { a: [0, 0.5, 0.34], b: [2, 0, 0.36], sag: 0.48 },
      { a: [0, 0.05, 0.22], b: [3, 0, 0.24], sag: 0.5 },
    ],
    nests: [
      { at: [3, 0.3], c: pt(x1 * 0.4, h * 0.26), r: [52, 40] },
      { at: [0, 0.72], c: pt(x1 * 0.46, h * 0.75), r: [78, 58], rot: 8 },
    ],
    silk: [[[0, 1.15], [1, 0.45], 0.08]],
    sigils: [{ c: pt(x1 * 0.86, h * 0.71), s: 50, k: 2 }],
    // the two open bays between the arms
    counters: [{ c: pt(x1 * 0.6, h * 0.74), r: [x1 * 0.28, h * 0.13], open: 0 }, { c: pt(x1 * 0.6, h * 0.29), r: [x1 * 0.28, h * 0.13], open: 0 }],
  }
}

export const S_: Draw = (f) => {
  const h = f.ch, x1 = f.w(450)
  return {
    body: [0, x1], left: 'round', right: 'round',
    prims: [
      // one spine from the upper-right terminal to the lower-left one
      {
        pts: [pt(x1 * 0.88, h * 0.84), pt(x1 * 0.56, h * 0.99), pt(x1 * 0.16, h * 0.86), pt(x1 * 0.19, h * 0.66), pt(x1 * 0.33, h * 0.59), pt(x1 * 0.52, h * 0.535), pt(x1 * 0.73, h * 0.43), pt(x1 * 0.87, h * 0.3), pt(x1 * 0.8, h * 0.1), pt(x1 * 0.46, h * 0.0), pt(x1 * 0.1, h * 0.13)],
        nodes: [0.2, 0.42, 0.56, 0.7, 0.84], cuts: 3, n: 161,
        ends: [{ len: 0.6, turns: [0.6, 0.9, 1.0], hook: 1, tip: 'claw', s: 0.6 }, { len: 0.58, turns: [0.6, 0.9, 1.0], hook: 1, tip: 'claw', s: 0.6 }],
        sites: [
          { u: 0.2, side: R, ang: 42, len: 0.5, lv: 3, bend: 0.8 },
          { u: 0.82, side: L, ang: 40, len: 0.46, lv: 3, bend: 0.8 },
          { u: 0.5, side: L, ang: 70, len: 0.16, lv: 1 }, { u: 0.5, side: R, ang: 70, len: 0.16, lv: 1 },
          { u: 0.06, side: L, ang: 50, len: 0.3, lv: 3, tip: 'fork' },
          { u: 0.95, side: R, ang: 50, len: 0.28, lv: 3 },
          { u: 0.36, side: R, ang: 55, len: 0.2, lv: 2 },
        ],
        drips: [{ u: 0.1, len: 0.26, hair: true }, { u: 0.56, len: 0.24 }, { u: 0.64, len: 0.3, hair: true }],
      },
    ],
    nests: [
      { at: [0, 0.36], c: pt(x1 * 0.52, h * 0.74), r: [78, 52], rot: -8 },
      { at: [0, 0.66], c: pt(x1 * 0.48, h * 0.25), r: [82, 52], rot: -8 },
    ],
    silk: [[[0, -0.25], [0, 0.32], 0.1], [[0, 1.25], [0, 0.68], 0.1]],
    sigils: [{ c: pt(x1 * 0.12, h * 0.36), s: 46, k: 0 }],
    counters: [{ c: pt(x1 * 0.56, h * 0.74), r: [x1 * 0.28, h * 0.1], rot: -8, open: -20 }, { c: pt(x1 * 0.44, h * 0.25), r: [x1 * 0.28, h * 0.1], rot: -8, open: 160 }],
  }
}

export const P_: Draw = (f) => {
  const h = f.ch, x1 = f.w(450), sx = f.W * 0.55
  return {
    body: [0, x1], right: 'round',
    prims: [
      {
        pts: [pt(sx + 14, h * 0.0), pt(sx - 24, h * 0.3), pt(sx + 22, h * 0.62), pt(sx - 8, h * 0.82), pt(sx, h * 0.96)],
        nodes: [0.26, 0.52, 0.94], cuts: 4,
        ends: [{ len: 0.62, turns: [0.8, 0.9, 0.9], hook: 1, tip: 'claw' }, { len: 0.7, turns: [0.45, 1.0, 1.0], hook: 1 }],
        sites: [
          { u: 0.1, side: L, ang: 130, len: 0.42, lv: 3, bend: -0.8 },
          { u: 0.3, side: L, ang: 60, len: 0.16, lv: 1 }, { u: 0.3, side: R, ang: 60, len: 0.16, lv: 1 },
          { u: 0.72, side: L, ang: 45, len: 0.36, lv: 3 },
        ],
      },
      {
        pts: [pt(sx, h * 0.94), pt(x1 * 0.58, h * 1.0), pt(x1 * 0.93, h * 0.8), pt(x1 * 0.78, h * 0.54), pt(x1 * 0.42, h * 0.47), pt(sx, h * 0.5)],
        w: 0.86, root: [true, true], nodes: [0.42, 0.75], cuts: 2,
        sites: [
          { u: 0.34, side: L, ang: 40, len: 0.55, lv: 3, bend: -0.9 },
          { u: 0.55, side: L, ang: 45, len: 0.3, lv: 3, tip: 'fork' },
          { u: 0.16, side: L, ang: 55, len: 0.3, lv: 3 },
        ],
        drips: [{ u: 0.7, len: 0.42, bulb: 1.5 }, { u: 0.82, len: 0.3, hair: true }],
      },
    ],
    webs: [
      { a: [0, 0.94, 0.78], b: [1, 0, 0.2], sag: 0.5 },
      { a: [0, 0.52, 0.66], b: [1, 1, 0.84], sag: 0.5 },
    ],
    nests: [{ at: [1, 0.55], c: pt(x1 * 0.52, h * 0.74), r: [88, 68] }],
    counters: [{ c: pt(x1 * 0.52, h * 0.74), r: [x1 * 0.24, h * 0.13] }, { c: pt(x1 * 0.62, h * 0.26), r: [x1 * 0.26, h * 0.18], open: -30 }],
    silk: [[[0, -0.3], [1, 0.62], 0.16], [[0, 1.2], [1, 0.3], 0.1]],
    sigils: [{ c: pt(x1 * 0.8, h * 0.2), s: 48, k: 1 }],
  }
}

export const I_: Draw = (f) => {
  const h = f.ch, sx = f.W * 0.6 + 20, x1 = sx * 2
  return {
    body: [0, x1],
    prims: [{
      pts: [pt(sx + 16, h * 0.02), pt(sx - 30, h * 0.3), pt(sx + 30, h * 0.62), pt(sx - 8, h * 0.82), pt(sx + 4, h * 0.97)],
      nodes: [0.08, 0.3, 0.5, 0.7, 0.92], cuts: 5,
      ends: [{ len: 0.6, turns: [-0.5, -0.9, -0.8], hook: -1, tip: 'claw' }, { len: 0.75, turns: [0.5, 1.0, 1.0], hook: 1, tip: 'fork' }],
      sites: [
        { u: 0.94, side: R, ang: 40, len: 0.55, lv: 3, bend: 0.9 },
        { u: 0.08, side: R, ang: 140, len: 0.45, lv: 3, bend: -0.9 },
        { u: 0.3, side: L, ang: 65, len: 0.1, lv: 1 }, { u: 0.3, side: R, ang: 65, len: 0.1, lv: 1 },
        { u: 0.7, side: L, ang: 65, len: 0.1, lv: 1 }, { u: 0.7, side: R, ang: 65, len: 0.1, lv: 1 },
        { u: 0.52, side: L, ang: 40, len: 0.36, lv: 3 },
        { u: 0.56, side: R, ang: 48, len: 0.3, lv: 3, tip: 'fork' },
      ],
      drips: [{ u: 1.12, len: 0.3, hair: true }],
    }],
    nests: [{ at: [0, 0.86], c: pt(sx - 105, h * 0.86), r: [62, 48] }],
    counters: [{ c: pt(sx - 105, h * 0.86), r: [90, 70], open: 200 }],
    silk: [[[0, 1.25], [0, 0.6], 0.12], [[0, -0.3], [0, 0.35], 0.12]],
  }
}

const N0 = (f: F, acc: boolean): Spec => {
  const h = f.ch, x1 = f.w(560), sx = f.W * 0.55, rx = x1 - sx, up = acc ? 0.4 : 1
  return {
    body: [0, x1],
    prims: [
      {
        pts: [pt(sx + 14, h * 0.02), pt(sx - 22, h * 0.3), pt(sx + 22, h * 0.62), pt(sx - 6, h * 0.85), pt(sx, h * 0.97)],
        nodes: [0.93], cuts: 3,
        ends: [{ len: 0.55, turns: [-0.5, -0.9, -0.7], hook: -1, tip: 'claw' }, { len: 0.7 * up, turns: [0.85, 1.0, 1.0], hook: 1 }],
        sites: [
          { u: 0.55, side: L, ang: 42, len: 0.45, lv: 3, bend: 0.8 },
          { u: 0.25, side: L, ang: 65, len: 0.16, lv: 1 }, { u: 0.25, side: R, ang: 65, len: 0.16, lv: 1 },
        ],
      },
      {
        pts: [pt(sx, h * 0.95), pt(x1 * 0.3, h * 0.74), pt(x1 * 0.46, h * 0.5), pt(x1 * 0.6, h * 0.32), pt(rx, h * 0.05)],
        w: 0.9, root: [true, true], nodes: [0.5], cuts: 2,
        sites: [
          { u: 0.5, side: L, ang: 70, len: 0.16, lv: 1 }, { u: 0.5, side: R, ang: 70, len: 0.16, lv: 1 },
          { u: 0.72, side: L, ang: 38, len: 0.34, lv: 3 },
          { u: 0.28, side: R, ang: 40, len: 0.3, lv: 3, tip: 'fork' },
        ],
        drips: [{ u: 0.36, len: 0.32, hair: true }, { u: 0.62, len: 0.26, bulb: 1.2 }],
      },
      {
        pts: [pt(rx - 4, h * 0.03), pt(rx + 6, h * 0.15), pt(rx - 22, h * 0.38), pt(rx + 22, h * 0.7), pt(rx, h * 0.98)],
        nodes: [0.06], cuts: 3,
        ends: [{ len: 0.55, turns: [0.8, 0.9, 0.8], hook: 1, tip: 'claw' }, { len: 0.72 * up, turns: [-0.85, -1.0, -1.0], hook: -1, s: 0.6 }],
        sites: [
          { u: 0.45, side: R, ang: 42, len: 0.45, lv: 3, bend: 0.8 },
          { u: 0.75, side: L, ang: 65, len: 0.16, lv: 1 }, { u: 0.75, side: R, ang: 65, len: 0.16, lv: 1 },
        ],
      },
    ],
    webs: [
      { a: [0, 0.94, 0.72], b: [1, 0, 0.24], sag: 0.5 },
      { a: [2, 0.06, 0.28], b: [1, 1, 0.76], sag: 0.5 },
    ],
    nests: [
      { at: [1, 0.55], c: pt(x1 * 0.3, h * 0.3), r: [58, 92], rot: -10 },
      { at: [1, 0.45], c: pt(x1 * 0.7, h * 0.7), r: [58, 92], rot: -10 },
    ],
    counters: [{ c: pt(x1 * 0.3, h * 0.3), r: [x1 * 0.12, h * 0.19], rot: -10, open: -90 }, { c: pt(x1 * 0.7, h * 0.7), r: [x1 * 0.12, h * 0.19], rot: -10, open: 90 }],
    silk: [[[0, 1.2], [1, 0.35], 0.1], [[2, -0.25], [1, 0.7], 0.1]],
  }
}
export const N_: Draw = (f) => N0(f, false)

/** Ñ: the tilde is a thorned bough floating over the reined-in crown. */
export const Ntilde_: Draw = (f) => {
  const s = N0(f, true), x1 = s.body[1], h = f.ch
  return {
    ...s,
    prims: [...rein(f, s.prims), {
      pts: [pt(x1 * 0.16, h * 1.26), pt(x1 * 0.38, h * 1.38), pt(x1 * 0.62, h * 1.26), pt(x1 * 0.84, h * 1.37)],
      w: 0.55, n: 61,
      ends: [{ len: 0.16, turns: [0.8, 1.0], hook: 1 }, { len: 0.2, turns: [0.8, 1.0], hook: 1, tip: 'claw' }],
      sites: [
        { u: 0.3, side: L, ang: 60, len: 0.12, lv: 2 }, { u: 0.7, side: R, ang: 60, len: 0.12, lv: 2 },
        { u: 0.5, side: L, ang: 75, len: 0.16, lv: 1 }, { u: 0.5, side: R, ang: 75, len: 0.16, lv: 1 },
      ],
    }],
  }
}

export const A_: Draw = (f) => {
  const h = f.ch, x1 = f.w(600), cx = x1 / 2
  return {
    body: [0, x1], left: 'diag', right: 'diag',
    prims: [
      {
        pts: [pt(x1 * 0.08, h * 0.02), pt(x1 * 0.24, h * 0.26), pt(x1 * 0.25, h * 0.5), pt(x1 * 0.34, h * 0.78), pt(cx - 22, h * 0.97)],
        nodes: [0.3, 0.6, 0.95], cuts: 4,
        ends: [{ len: 0.55, turns: [-0.8, -0.9, -0.8], hook: -1, tip: 'claw' }, { len: 0.62, turns: [0.7, 0.9, 1.1], hook: 1, tip: 'fork', s: 0.6 }],
        sites: [
          { u: 0.72, side: L, ang: 40, len: 0.46, lv: 3, bend: 1.5 },
          { u: 0.5, side: L, ang: 65, len: 0.16, lv: 1 }, { u: 0.5, side: R, ang: 65, len: 0.16, lv: 1 },
        ],
      },
      {
        pts: [pt(x1 * 0.92, h * 0.02), pt(x1 * 0.76, h * 0.26), pt(x1 * 0.75, h * 0.5), pt(x1 * 0.66, h * 0.78), pt(cx + 22, h * 0.97)],
        nodes: [0.3, 0.6, 0.95], cuts: 4,
        ends: [{ len: 0.55, turns: [0.8, 0.9, 0.8], hook: 1, tip: 'claw' }, { len: 0.62, turns: [-0.7, -0.9, -1.1], hook: -1, tip: 'fork', s: 0.6 }],
        sites: [
          { u: 0.72, side: R, ang: 40, len: 0.46, lv: 3, bend: 1.5 },
          { u: 0.5, side: L, ang: 65, len: 0.16, lv: 1 }, { u: 0.5, side: R, ang: 65, len: 0.16, lv: 1 },
        ],
      },
      {
        pts: [pt(x1 * 0.18, h * 0.33), pt(x1 * 0.38, h * 0.24), pt(x1 * 0.62, h * 0.3), pt(x1 * 0.82, h * 0.33)],
        w: 0.7, root: [true, true], nodes: [0.5], cuts: 2,
        sites: [{ u: 0.5, side: R, ang: 60, len: 0.12, lv: 2 }],
        drips: [{ u: 0.3, len: 0.3, hair: true }, { u: 0.62, len: 0.4, bulb: 1.6 }],
      },
    ],
    webs: [
      { a: [0, 0.95, 0.76], b: [1, 0.95, 0.76], sag: 0.45 },
      { a: [0, 0.3, 0.48], b: [2, 0, 0.22], sag: 0.5 },
      { a: [1, 0.3, 0.48], b: [2, 1, 0.78], sag: 0.5 },
    ],
    nests: [{ at: [0, 0.8], c: pt(cx, h * 0.56), r: [52, 78] }],
    counters: [{ c: pt(cx, h * 0.56), r: [x1 * 0.1, h * 0.15] }, { c: pt(cx, h * 0.1), r: [x1 * 0.16, h * 0.1], open: -90 }],
    silk: [[[0, 1.3], [1, 1.3], 0.18], [[0, -0.3], [2, 0.3], 0.1], [[1, -0.3], [2, 0.7], 0.1]],
    sigils: [{ c: pt(cx, h * 1.18), s: 46, k: 1 }],
  }
}
