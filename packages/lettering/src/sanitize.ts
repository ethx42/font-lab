/**
 * Allow-list validator for the SVG this package emits (defence in depth: the model holds no markup, but every SVG
 * that leaves the server passes here). Rejects anything that could run code or fetch: scripts, event handlers,
 * foreignObject, styles, entities, external or javascript: references, and images. `picture` lets in one
 * thing, for the finishes shaded per pixel: a PNG held in the file itself.
 */
const ELEMENTS = new Set([
  'svg', 'g', 'defs', 'title', 'desc', 'path', 'rect', 'circle', 'ellipse', 'use', 'clipPath', 'mask', 'linearGradient', 'radialGradient', 'stop',
  'filter', 'feGaussianBlur', 'feComponentTransfer', 'feFuncR', 'feFuncG', 'feFuncB', 'feFuncA', 'feColorMatrix', 'feSpecularLighting', 'feDiffuseLighting',
  'feDistantLight', 'fePointLight', 'feComposite', 'feTurbulence', 'feMerge', 'feMergeNode', 'feOffset', 'feFlood', 'feBlend', 'feMorphology',
])
const ATTRS = new Set([
  'xmlns', 'width', 'height', 'viewBox', 'id', 'd', 'fill', 'fill-rule', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linejoin', 'stroke-linecap', 'stroke-opacity', 'stroke-dasharray',
  'opacity', 'transform', 'href', 'clip-path', 'clipPathUnits', 'mask', 'filter', 'x', 'y', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2', 'offset', 'stop-color',
  'stop-opacity', 'gradientUnits', 'gradientTransform', 'filterUnits', 'primitiveUnits', 'color-interpolation-filters', 'in', 'in2', 'result', 'stdDeviation',
  'type', 'tableValues', 'slope', 'intercept', 'values', 'surfaceScale', 'specularConstant', 'specularExponent', 'diffuseConstant', 'lighting-color', 'azimuth', 'elevation', 'z',
  'operator', 'k1', 'k2', 'k3', 'k4', 'baseFrequency', 'numOctaves', 'seed', 'stitchTiles', 'dx', 'dy', 'flood-color', 'flood-opacity', 'mode', 'radius', 'maskUnits',
])
const LOCAL_REF = /^#[A-Za-z][\w-]*$/
/** Pixels only: a PNG cannot carry markup or scripts, unlike an SVG or HTML data URI. */
const EMBEDDED_PNG = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/
const URL_VALUE = /url\(\s*([^)]*)\)/gi

export class UnsafeSvgError extends Error {}

export const assertSafeSvg = (svg: string, { picture = false } = {}): void => {
  const fail = (why: string) => {
    throw new UnsafeSvgError(`unsafe SVG: ${why}`)
  }
  if (/<!|<\?|\]\]>/.test(svg)) fail('doctype, entity, CDATA or processing instruction')
  if (!/^\s*<svg[\s>]/.test(svg)) fail('must start with <svg>')
  const tag = /<\/?([A-Za-z][\w:-]*)([^>]*)>|([^<]+)/g
  let m: RegExpExecArray | null
  let depth = 0
  while ((m = tag.exec(svg))) {
    if (m[3] !== undefined) {
      if (depth === 0 && m[3].trim()) fail('text outside the root')
      continue
    }
    const [whole, name, rest] = m
    if (!ELEMENTS.has(name) && !(picture && name === 'image')) fail(`element <${name}>`)
    if (whole.startsWith('</')) {
      depth--
      continue
    }
    if (!whole.endsWith('/>')) depth++
    const attr = /([^\s=/]+)\s*=\s*("([^"]*)"|'([^']*)')/g
    const stripped = rest.replace(attr, '').replace(/\/\s*$/, '').trim()
    if (stripped) fail(`malformed attributes in <${name}>`)
    let a: RegExpExecArray | null
    while ((a = attr.exec(rest))) {
      const key = a[1], value = a[3] ?? a[4] ?? ''
      if (!ATTRS.has(key)) fail(`attribute ${key} on <${name}>`)
      if (name === 'image' && key === 'href') {
        if (!EMBEDDED_PNG.test(value)) fail('image that is not an embedded PNG')
        continue
      }
      if (/javascript:|data:|&#|&[a-z]+;/i.test(value) && key !== 'd') fail(`value of ${key}`)
      if (key === 'href' && !LOCAL_REF.test(value)) fail('external reference')
      for (const u of value.matchAll(URL_VALUE)) if (!LOCAL_REF.test(u[1].trim().replace(/^['"]|['"]$/g, ''))) fail('external url()')
      if (key === 'xmlns' && value !== 'http://www.w3.org/2000/svg') fail('namespace')
    }
  }
  if (depth !== 0) fail('unbalanced tags')
}

export const isSafeSvg = (svg: string, opts?: { picture?: boolean }) => {
  try {
    assertSafeSvg(svg, opts)
    return true
  } catch {
    return false
  }
}
