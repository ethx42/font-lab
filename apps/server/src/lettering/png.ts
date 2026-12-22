import { crc32, deflateSync } from 'node:zlib'
import type { Pixels } from '@lab/lettering'

const chunk = (type: string, data: Uint8Array) => {
  const body = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

/** RGB rows, each stored as the difference from the one above (smooth shading compresses well that way), deflated. */
export const packRows = ({ width, height, data }: Pixels) => {
  const row = width * 3 + 1, raw = Buffer.alloc(row * height)
  for (let y = 0; y < height; y++) {
    raw[y * row] = 2
    for (let x = 0; x < width; x++)
      for (let c = 0; c < 3; c++) raw[y * row + 1 + x * 3 + c] = data[(y * width + x) * 4 + c] - (y ? data[((y - 1) * width + x) * 4 + c] : 0)
  }
  return deflateSync(raw, { level: 4 })
}

export const encodePng = ({ width, height }: Pixels, rows: Uint8Array) => {
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width)
  head.writeUInt32BE(height, 4)
  head.set([8, 2], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', rows), chunk('IEND', new Uint8Array())])
}
