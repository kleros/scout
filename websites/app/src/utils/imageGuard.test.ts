import { after, before, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import {
  LIMITS,
  checkDataImage,
  isAllowedSize,
  loadCheckedImage,
  readImageSize,
  toGatewayUrl,
} from './imageGuard'
import {
  getAllowedAttachmentUrl,
  isSafeNavigationUrl,
  toNavigationUrl,
} from './url-validation'

const GATEWAY = 'https://cdn.kleros.link'
const CIDV0 = 'QmT78zSuBmuS4z925WZfrqQ1qHaJ56DQaTfyMUF7F8ff5o'
const CIDV1 = 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi'

const concatParts = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}
const tag = (type: string) => [...type].map((c) => c.charCodeAt(0))

function pngHeader(width: number, height: number, frames?: number) {
  const parts = [
    Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  ]
  const chunk = (type: string, data: Uint8Array) => {
    const c = new Uint8Array(12 + data.length)
    new DataView(c.buffer).setUint32(0, data.length)
    c.set(tag(type), 4)
    c.set(data, 8)
    return c
  }
  const ihdr = new Uint8Array(13)
  new DataView(ihdr.buffer).setUint32(0, width)
  new DataView(ihdr.buffer).setUint32(4, height)
  ihdr.set([8, 2, 0, 0, 0], 8)
  parts.push(chunk('IHDR', ihdr))
  if (frames) {
    const a = new Uint8Array(8)
    new DataView(a.buffer).setUint32(0, frames)
    parts.push(chunk('acTL', a))
  }
  parts.push(chunk('IDAT', new Uint8Array(4)))
  return concatParts(parts)
}
const padded = (head: Uint8Array, size: number) => {
  const out = new Uint8Array(size)
  out.set(head)
  return out
}
const sof = (w: number, h: number) => [
  0xff,
  0xc0,
  0,
  11,
  8,
  h >> 8,
  h & 255,
  w >> 8,
  w & 255,
  3,
  0,
  0,
  0,
]
const sos = [0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 0x12, 0x34]
const jpegHeader = (w: number, h: number) =>
  Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, ...sof(w, h)])
const jpegFile = (parts: number[][]) =>
  Uint8Array.from([0xff, 0xd8, ...parts.flat(), 0xff, 0xd9])
// A JPEG with 120 KB of APP1 metadata before its size, as phones write.
const jpegWithMetadata = (w: number, h: number) => {
  const app = (n: number) => {
    const a = new Uint8Array(4 + n)
    a.set([0xff, 0xe1, (n + 2) >> 8, (n + 2) & 255])
    return a
  }
  return concatParts([
    Uint8Array.from([0xff, 0xd8]),
    app(60_000),
    app(60_000),
    Uint8Array.from(sof(w, h)),
    new Uint8Array(1000),
  ])
}
const gifHeader = (w: number, h: number) =>
  Uint8Array.from([
    ...[71, 73, 70, 56, 57, 97],
    ...[w & 255, w >> 8, h & 255, h >> 8, 0, 0, 0, 0x2c],
  ])
// A static or animated GIF whose LZW data is full of 0x2C bytes.
function gifFile(w: number, h: number, frameCount: number, dataBytes = 60_000) {
  const out = [
    ...[71, 73, 70, 56, 57, 97, w & 255, w >> 8, h & 255, h >> 8, 0x80, 0, 0],
    ...new Array(6).fill(0),
  ]
  for (let f = 0; f < frameCount; f++) {
    out.push(0x21, 0xf9, 4, 0, 0, 0, 0, 0)
    out.push(0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0, 2)
    for (let left = Math.floor(dataBytes / frameCount); left > 0; left -= 255) {
      const n = Math.min(255, left)
      out.push(n, ...new Array(n).fill(0x2c))
    }
    out.push(0)
  }
  out.push(0x3b)
  return Uint8Array.from(out)
}
// Animated WebP: VP8X with the animation flag, then one ANMF chunk per frame.
function webpAnimated(w: number, h: number, frames: number) {
  const chunk = (type: string, size: number) => {
    const c = new Uint8Array(8 + size)
    c.set(tag(type))
    new DataView(c.buffer).setUint32(4, size, true)
    return c
  }
  const vp8x = chunk('VP8X', 10)
  vp8x[8] = 0x02
  vp8x.set(
    [
      ...[(w - 1) & 255, ((w - 1) >> 8) & 255, (w - 1) >> 16],
      ...[(h - 1) & 255, ((h - 1) >> 8) & 255, (h - 1) >> 16],
    ],
    12,
  )
  // Each frame: a 16-byte ANMF header, then a VP8L sub-chunk (5 bytes, padded to 6) ending at the frame's end.
  const frame = () => {
    const anmf = chunk('ANMF', 16 + 14)
    anmf.set(tag('VP8L'), 24)
    new DataView(anmf.buffer).setUint32(28, 5, true)
    anmf[32] = 0x2f
    return anmf
  }
  const body = concatParts([vp8x, ...Array.from({ length: frames }, frame)])
  const head = new Uint8Array(12)
  head.set(tag('RIFF'))
  new DataView(head.buffer).setUint32(4, 4 + body.length, true)
  head.set(tag('WEBP'), 8)
  return concatParts([head, body])
}
const allowed = (bytes: Uint8Array) => isAllowedSize(readImageSize(bytes))
const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64')
const dataJpeg = (bytes: Uint8Array) =>
  checkDataImage(`data:image/jpeg;base64,${b64(bytes)}`)

describe('toGatewayUrl', () => {
  it('maps IPFS references to the Kleros gateway', () => {
    const accept: Record<string, string> = {
      [`/ipfs/${CIDV0}/logo.png`]: `${GATEWAY}/ipfs/${CIDV0}/logo.png`,
      [`ipfs://${CIDV0}`]: `${GATEWAY}/ipfs/${CIDV0}`,
      [`ipfs/${CIDV1}`]: `${GATEWAY}/ipfs/${CIDV1}`,
      [`https://ipfs.io/ipfs/${CIDV0}/a.png`]: `${GATEWAY}/ipfs/${CIDV0}/a.png`,
      [`ipfs://ipfs/${CIDV0}`]: `${GATEWAY}/ipfs/${CIDV0}`,
      [`ipfs://${CIDV0}?filename=a.png`]: `${GATEWAY}/ipfs/${CIDV0}`,
      [`/ipfs/${CIDV0}?x=1`]: `${GATEWAY}/ipfs/${CIDV0}`,
      [`/ipfs/${CIDV0}/logo.png?filename=a.svg#x`]: `${GATEWAY}/ipfs/${CIDV0}/logo.png`,
    }
    for (const cid of [
      'zdj7WWeQ43G6JJvLWQWZpyHuAMq6uYWRjkBXFad11vE2LHhQ7', // base58btc
      'f01701220c3c4733ec8affd06cf9e9ff50ffc6bcd2ec85a6170004bb709669c31de94391a', // base16
      'k2k4r8jl0yz8qjgqbmc2cdu5hkqek5rj6flgnlkyywynci20j0iuyfuj', // base36
      CIDV1.toUpperCase(), // base32, upper case
    ])
      accept[`/ipfs/${cid}/a.png`] = `${GATEWAY}/ipfs/${cid}/a.png`
    for (const [input, expected] of Object.entries(accept))
      assert.equal(toGatewayUrl(input), expected, input)
  })

  it('returns null for anything that is not a gateway IPFS path', () => {
    for (const input of [
      '.evil.example/x.png',
      '@evil.example/x.png',
      'https://evil.example/x.png',
      '//evil.example/x',
      'javascript:alert(1)',
      'data:text/html,x',
      '/ipfs/short/x',
      `/ipfs/${CIDV0}/../../x`,
      `/ipfs/${CIDV0}/../${CIDV0}XX`,
      `/ipfs/${CIDV0}/../../ipns/${CIDV0}`,
      `/ipfs/${CIDV0}/a..%2F..%2Fx`,
      `/ipfs/${CIDV0}/a%5Cb`,
      `/ipfs/${CIDV0}@evil.example`,
      `https://cdn.kleros.link@evil.example/ipfs/${CIDV0}`,
      `https://user:secret@ipfs.io/ipfs/${CIDV0}/a.png`,
      `https://:secret@cdn.kleros.link/ipfs/${CIDV0}`,
      `/ipfs/k2k4r8jl0yz8qjgqbmc2cdu5hkqek5rj6flgnlkyywynci20j0iuyfuj/../../x`,
      `/ipfs/zdj7WWeQ43G6JJvLWQWZpyHuAMq6uYWRjkBXFad11vE2LHhQ7.evil/x`,
      '',
      undefined,
      'https://evil.example/not-ipfs/x',
    ])
      assert.equal(toGatewayUrl(input), null, String(input))
  })
})

describe('toGatewayUrl on stored values of any size', () => {
  it('cuts a query made of many question marks in linear time', () => {
    for (const prefix of ['ipfs://', `/ipfs/${CIDV0}`]) {
      const started = performance.now()
      const result = toGatewayUrl(prefix + '?'.repeat(50_000) + '\nx')
      assert.ok(performance.now() - started < 1000, prefix)
      assert.equal(
        result,
        prefix === 'ipfs://' ? null : `${GATEWAY}/ipfs/${CIDV0}`,
      )
    }
  })

  it('cuts a long query and still maps the CID', () => {
    assert.equal(
      toGatewayUrl(`ipfs://${CIDV0}?${'a'.repeat(200_000)}`),
      `${GATEWAY}/ipfs/${CIDV0}`,
    )
    assert.equal(
      toGatewayUrl(`ipfs://${CIDV0}#${'a'.repeat(200_000)}\nx`),
      `${GATEWAY}/ipfs/${CIDV0}`,
    )
  })

  it('returns null for a 6,000,000 character CID without throwing', () => {
    assert.equal(toGatewayUrl(`ipfs://b${'a'.repeat(6_000_000)}`), null)
  })

  it('bounds the CID to 200 characters', () => {
    assert.notEqual(toGatewayUrl(`ipfs://b${'a'.repeat(199)}`), null)
    assert.equal(toGatewayUrl(`ipfs://b${'a'.repeat(200)}`), null)
  })

  it('returns null when URL throws on a long input', () => {
    const RealURL = globalThis.URL
    globalThis.URL = class extends RealURL {
      constructor(input: string | URL, base?: string | URL) {
        if (String(input).length > 1000) throw new TypeError('Invalid URL')
        super(input, base)
      }
    } as typeof URL
    try {
      assert.equal(toGatewayUrl(`ipfs://${CIDV0}/${'a'.repeat(2000)}`), null)
      assert.equal(
        toGatewayUrl(`https://other.example/ipfs/${CIDV0}/${'a'.repeat(2000)}`),
        null,
      )
    } finally {
      globalThis.URL = RealURL
    }
  })
})

describe('isSafeNavigationUrl', () => {
  it('rejects a URL with a username or password', () => {
    assert.equal(isSafeNavigationUrl('https://files.example/x'), true)
    for (const input of [
      'https://cdn.kleros.link@evil.example/x',
      'https://user:secret@example.com/x',
      'https://:secret@example.com/x',
    ])
      assert.equal(isSafeNavigationUrl(input), false, input)
  })
})

describe('toNavigationUrl', () => {
  it('returns an empty string for a value that is not a string', () => {
    for (const input of [5, {}, ['https://x.example']])
      assert.equal(toNavigationUrl(input as unknown as string), '')
  })
})

describe('getAllowedAttachmentUrl', () => {
  it('blocks a URL with a username or password', () => {
    for (const input of [
      `https://user@cdn.kleros.link/ipfs/${CIDV0}/file.pdf`,
      `https://user:secret@cdn.kleros.link/ipfs/${CIDV0}/file.pdf`,
    ])
      assert.equal(getAllowedAttachmentUrl(input), undefined, input)
  })

  it('allows only gateway URLs under /ipfs/<valid CID>', () => {
    assert.equal(
      getAllowedAttachmentUrl(`${GATEWAY}/ipfs/${CIDV0}/policy.pdf`),
      `${GATEWAY}/ipfs/${CIDV0}/policy.pdf`,
    )
    for (const input of [
      `${GATEWAY}/ipfs/not-a-cid/policy.pdf`,
      `${GATEWAY}/other/${CIDV0}`,
      `https://other.example/ipfs/${CIDV0}`,
      `${GATEWAY}/ipfs/`,
    ])
      assert.equal(getAllowedAttachmentUrl(input), undefined, input)
  })
})

describe('readImageSize and isAllowedSize', () => {
  it('pins the limits', () => {
    assert.deepEqual(LIMITS, {
      maxSide: 8192,
      maxPixels: 50_000_000,
      maxBytes: 20_000_000,
      maxFrames: 1000,
      headBytes: 65_536,
    })
  })

  it('allows images within the limits', () => {
    assert.equal(allowed(pngHeader(512, 512)), true)
    assert.equal(allowed(jpegHeader(800, 600)), true)
    assert.equal(allowed(gifHeader(400, 300)), true)
    assert.equal(allowed(pngHeader(6000, 4000)), true)
  })

  it('counts GIF frames by block, not by 0x2C bytes in the image data', () => {
    assert.equal(readImageSize(gifFile(400, 300, 1))?.frames, 1)
    assert.equal(allowed(gifFile(400, 300, 1)), true)
    assert.equal(readImageSize(gifFile(400, 300, 12, 12_000))?.frames, 12)
    assert.equal(allowed(gifFile(2000, 2000, 20, 20_000)), false)
  })

  it('rejects oversized, many-frame, SVG and non-image input', () => {
    assert.equal(allowed(pngHeader(60000, 60000)), false)
    assert.equal(allowed(pngHeader(9000, 10)), false)
    assert.equal(allowed(pngHeader(1000, 1000, 500)), false)
    assert.equal(allowed(pngHeader(8000, 8000)), false)
    assert.equal(allowed(jpegHeader(60000, 60000)), false)
    assert.equal(
      allowed(
        new TextEncoder().encode(
          "<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'/>",
        ),
      ),
      false,
    )
    assert.equal(
      allowed(new TextEncoder().encode('<!doctype html><script>x</script>')),
      false,
    )
  })
})

describe('decoder quirks', () => {
  it('sizes a GIF by its largest frame, not only the logical screen', () => {
    const gif = Uint8Array.from([
      ...[71, 73, 70, 56, 57, 97, 1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 0, 0, 0],
      ...[0x2c, 0, 0, 0, 0, 20000 & 255, 20000 >> 8, 20000 & 255, 20000 >> 8],
      ...[0, 2, 2, 0x44, 1, 0, 0x3b],
    ])
    assert.equal(readImageSize(gif)?.width, 20000)
    assert.equal(readImageSize(gif)?.height, 20000)
    assert.equal(allowed(gif), false)
  })

  it('rejects a GIF whose graphic control extension is not 4 bytes', () => {
    const gif = Uint8Array.from([
      ...[71, 73, 70, 56, 57, 97, 10, 0, 10, 0, 0, 0, 0],
      ...[0x21, 0xf9, 1, 0, 0],
      ...[0x2c, 0, 0, 0, 0, 10, 0, 10, 0, 0, 2, 2, 0x44, 1, 0, 0x3b],
    ])
    assert.equal(readImageSize(gif), null)
  })

  it('sizes a GIF frame by its offset plus its size', () => {
    const gif = Uint8Array.from([
      ...[71, 73, 70, 56, 57, 97, 1, 0, 1, 0, 0, 0, 0],
      ...[0x2c, 9000 & 255, 9000 >> 8, 0, 0, 10, 0, 10, 0],
      ...[0, 2, 2, 0x44, 1, 0, 0x3b],
    ])
    assert.equal(readImageSize(gif)?.width, 9010)
    assert.equal(readImageSize(gif)?.height, 10)
    assert.equal(allowed(gif), false)
  })

  it('rejects a GIF application block of a non-standard shape', () => {
    const gif = (subLength: number) =>
      Uint8Array.from([
        ...[71, 73, 70, 56, 57, 97, 10, 0, 10, 0, 0, 0, 0],
        ...[0x21, 0xff, 11, ...tag('NETSCAPE2.0'), subLength],
        ...new Array(subLength).fill(1),
        0,
        ...[0x2c, 0, 0, 0, 0, 10, 0, 10, 0, 0, 2, 2, 0x44, 1, 0, 0x3b],
      ])
    assert.notEqual(readImageSize(gif(3)), null)
    assert.equal(readImageSize(gif(1)), null)
  })

  it('rejects an APNG with an invalid, repeated or wrong-length acTL', () => {
    const actl = (length: number, frames: number) => {
      const c = new Uint8Array(12 + length)
      new DataView(c.buffer).setUint32(0, length)
      c.set(tag('acTL'), 4)
      new DataView(c.buffer).setUint32(8, frames)
      return c
    }
    const base = pngHeader(100, 100)
    const withChunks = (...chunks: Uint8Array[]) =>
      concatParts([base.subarray(0, 33), ...chunks, base.subarray(33)])
    assert.equal(readImageSize(withChunks(actl(8, 2)))?.frames, 2)
    assert.equal(readImageSize(withChunks(actl(8, 0), actl(8, 500))), null)
    assert.equal(readImageSize(withChunks(actl(8, 1), actl(8, 500))), null)
    assert.equal(readImageSize(withChunks(actl(12, 1))), null)
  })

  it('reads static lossless and lossy WebP sizes', () => {
    const riff = (kind: string, payload: number[]) => {
      const body = Uint8Array.from([
        ...tag(kind),
        payload.length,
        0,
        0,
        0,
        ...payload,
      ])
      const head = new Uint8Array(12)
      head.set(tag('RIFF'))
      new DataView(head.buffer).setUint32(4, 4 + body.length, true)
      head.set(tag('WEBP'), 8)
      return concatParts([head, body, new Uint8Array(16)])
    }
    // VP8L: signature 0x2f, then 14-bit width-1 and height-1.
    const bits = (16000 - 1) | ((2 - 1) << 14)
    const lossless = riff('VP8L', [
      0x2f,
      bits & 255,
      (bits >> 8) & 255,
      (bits >> 16) & 255,
      (bits >> 24) & 255,
    ])
    assert.equal(readImageSize(lossless)?.width, 16000)
    assert.equal(readImageSize(lossless)?.height, 2)
    // VP8: frame tag, start code, then 14-bit width and height.
    const lossy = riff('VP8 ', [
      ...[0, 0, 0, 0x9d, 0x01, 0x2a],
      ...[16000 & 255, 16000 >> 8, 2, 0],
    ])
    assert.equal(readImageSize(lossy)?.width, 16000)
    assert.equal(readImageSize(lossy)?.height, 2)
  })

  it('skips JPEG bytes and 0xFF fill up to the next marker, as libjpeg does', () => {
    const junk = Uint8Array.from([
      ...[0xff, 0xd8, 0xff, 0x00, 0x12, 0x34],
      ...sof(60000, 60000),
    ])
    assert.equal(readImageSize(junk)?.width, 60000)
    const fill = Uint8Array.from([
      ...[0xff, 0xd8, 0xff, 0xff],
      ...sof(60000, 60000),
    ])
    assert.equal(readImageSize(fill)?.width, 60000)
  })
})

describe('JPEG structure', () => {
  it('accepts one frame header with a few scans', () => {
    assert.notEqual(dataJpeg(jpegFile([sof(64, 64), sos, sos])), null)
  })

  it('refuses a second frame header, even after SOI', () => {
    assert.equal(
      dataJpeg(jpegFile([sof(8, 8), sos, sof(60000, 60000), sos])),
      null,
    )
    assert.equal(
      dataJpeg(jpegFile([sof(8, 8), [0xff, 0xd8], sof(60000, 60000), sos])),
      null,
    )
  })

  it('treats TEM and RST as standalone markers', () => {
    const file = jpegFile([[0xff, 0x01], [0xff, 0xd3], sof(64, 48), sos])
    assert.equal(readImageSize(file)?.width, 64)
    assert.equal(readImageSize(file)?.height, 48)
  })

  it('refuses reserved markers, which decoders skip without reading a length', () => {
    // The marker's length covers the 40 scans after it, so only the reserved-marker rule can catch them.
    const file = jpegFile([
      sof(64, 64),
      sos,
      [0xff, 0x02, (2 + 40 * 12) >> 8, (2 + 40 * 12) & 255],
      ...new Array(40).fill(sos),
    ])
    assert.equal(dataJpeg(file), null)
  })

  it('refuses a segment length below 2 and more than 32 scans', () => {
    assert.equal(
      readImageSize(jpegFile([[0xff, 0xe0, 0, 1], sof(64, 64), sos])),
      null,
    )
    assert.equal(
      dataJpeg(jpegFile([sof(64, 64), ...new Array(33).fill(sos)])),
      null,
    )
  })
})

describe('JPEG images stored after the first', () => {
  const oneComponentFrame = (w: number, h: number) => [
    ...[0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255],
    ...[1, 1, 0x11, 0],
  ]
  const image = (w: number, h: number, scans = 1) =>
    jpegFile([oneComponentFrame(w, h), ...new Array(scans).fill(sos)])
  const mpf = (
    first: Uint8Array,
    extras: Uint8Array[],
    {
      offsets,
      tags = 1,
      count = extras.length + 1,
    }: { offsets?: number[]; tags?: number; count?: number } = {},
  ) => {
    const entryBytes = 16 * count
    const ifdSize = 2 + 12 * (1 + tags) + 4
    const length = 2 + 4 + 8 + ifdSize + entryBytes
    const base = 10
    const positions: number[] = []
    let at = first.length + 2 + length
    for (const e of extras) {
      positions.push(at)
      at += e.length
    }
    const out = [
      ...[0xff, 0xe2, length >> 8, length & 255, 0x4d, 0x50, 0x46, 0],
      ...[0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8],
    ]
    const w16 = (v: number) => out.push(v >> 8, v & 255)
    const w32 = (v: number) =>
      out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255)
    w16(1 + tags)
    w16(0xb001)
    w16(4)
    w32(1)
    w32(count)
    const entriesAt = 8 + 2 + 12 * (1 + tags) + 4
    for (let t = 0; t < tags; t++) {
      w16(0xb002)
      w16(7)
      w32(entryBytes)
      w32(entriesAt)
    }
    w32(0)
    for (let k = 0; k < count; k++) {
      w32(0x20000)
      w32(0)
      w32(k === 0 ? 0 : (offsets?.[k - 1] ?? (positions[k - 1] ?? 0) - base))
      w16(0)
      w16(0)
    }
    return concatParts([
      first.subarray(0, 2),
      Uint8Array.from(out),
      first.subarray(2),
      ...extras,
    ])
  }
  const mpfSegment = (targets: Array<[number, number]>, little = false) => {
    const n = targets.length + 1
    const body = new Uint8Array(4 + 38 + 16 * n)
    const view = new DataView(body.buffer)
    body.set([0x4d, 0x50, 0x46, 0])
    body.set(little ? [0x49, 0x49, 0x2a, 0] : [0x4d, 0x4d, 0, 0x2a], 4)
    view.setUint32(8, 8, little)
    view.setUint16(12, 2, little)
    view.setUint16(14, 0xb001, little)
    view.setUint16(16, 4, little)
    view.setUint32(18, 1, little)
    view.setUint32(22, n, little)
    view.setUint16(26, 0xb002, little)
    view.setUint16(28, 7, little)
    view.setUint32(30, 16 * n, little)
    view.setUint32(34, 38, little)
    view.setUint32(42, 0x030000, little)
    targets.forEach(([offset, size], k) => {
      view.setUint32(42 + 16 * (k + 1) + 4, size, little)
      view.setUint32(42 + 16 * (k + 1) + 8, offset, little)
    })
    return [
      0xff,
      0xe2,
      (body.length + 2) >> 8,
      (body.length + 2) & 255,
      ...body,
    ]
  }
  const TIFF = 10

  it('refuses a 16x16 JPEG followed by a 30000x30000 JPEG', () => {
    assert.equal(
      dataJpeg(concatParts([image(16, 16), image(30000, 30000)])),
      null,
    )
  })

  it('accepts a 4000x3000 photo with a 1000x750 gain map, appended or listed in an MPF index', () => {
    const photo = image(4000, 3000)
    const gain = image(1000, 750)
    assert.notEqual(dataJpeg(concatParts([photo, gain])), null)
    assert.notEqual(dataJpeg(mpf(photo, [gain])), null)
  })

  it('refuses when the images together exceed the pixel budget', () => {
    assert.equal(
      dataJpeg(concatParts([image(7000, 6000), image(3000, 3000)])),
      null,
    )
    assert.equal(dataJpeg(mpf(image(7000, 6000), [image(3000, 3000)])), null)
  })

  it('refuses an MPF index with 5 entries and more than 4 stored images', () => {
    const small = image(16, 16)
    assert.equal(dataJpeg(mpf(small, [small, small, small, small])), null)
    assert.notEqual(dataJpeg(mpf(small, [small, small, small])), null)
    assert.equal(
      dataJpeg(concatParts([small, small, small, small, small])),
      null,
    )
    assert.notEqual(dataJpeg(concatParts([small, small, small, small])), null)
  })

  it('counts an appended image whose SOI is followed by bytes before its first marker', () => {
    const withJunk = Uint8Array.from([
      ...[0xff, 0xd8, 0x00, 0x12],
      ...image(30000, 30000).subarray(2),
    ])
    assert.equal(dataJpeg(concatParts([image(16, 16), withJunk])), null)
    const smallWithJunk = Uint8Array.from([
      ...[0xff, 0xd8, 0x00, 0x12],
      ...image(16, 16).subarray(2),
    ])
    assert.notEqual(dataJpeg(concatParts([image(16, 16), smallWithJunk])), null)
  })

  it('refuses an extra image that does not parse, instead of skipping it', () => {
    const extras = [
      [0xff, 0xd8, 0xff, 0xe0, 0, 1, 0, 0],
      [0xff, 0xd8, 0xff, 0xd9],
      [0xff, 0xd8, 0xff, 0xd8, 0, 0, 0],
    ]
    for (const extra of extras)
      assert.equal(
        dataJpeg(concatParts([image(16, 16), Uint8Array.from(extra)])),
        null,
        String(extra),
      )
  })

  it('applies the plain-JPEG and side checks to extra images', () => {
    const twoFrames = jpegFile([sof(8, 8), sos, sof(60000, 60000), sos])
    assert.equal(dataJpeg(concatParts([image(16, 16), twoFrames])), null)
    assert.equal(
      dataJpeg(concatParts([image(16, 16), image(16, 16, 33)])),
      null,
    )
    assert.equal(dataJpeg(concatParts([image(16, 16), image(9000, 10)])), null)
    assert.equal(dataJpeg(concatParts([image(16, 16), image(0, 10)])), null)
    assert.notEqual(
      dataJpeg(concatParts([image(16, 16), image(1000, 750, 10)])),
      null,
    )
  })

  for (const little of [false, true])
    it(`counts an image an MPF entry points to inside the first image (little-endian ${little})`, () => {
      const gainMap = image(8192, 8192)
      const app15 = [
        ...[0xff, 0xef],
        ...[(gainMap.length + 2) >> 8, (gainMap.length + 2) & 255],
      ]
      const build = (targets: Array<[number, number]>) =>
        Uint8Array.from([
          ...[0xff, 0xd8],
          ...mpfSegment(targets, little),
          ...app15,
          ...gainMap,
          ...oneComponentFrame(64, 64),
          ...sos,
          ...[0xff, 0xd9],
        ])
      const at = 2 + mpfSegment([[0, 0]]).length + 4
      assert.equal(readImageSize(build([[0, 0]]))?.width, 64)
      assert.equal(dataJpeg(build([[at - TIFF, gainMap.length]])), null)
      assert.equal(dataJpeg(build([[at - TIFF, 1 << 30]])), null)
      assert.notEqual(dataJpeg(build([])), null)
    })

  it('counts the first image again when an MPF target runs into its data', () => {
    const build = (w: number, h: number, targets: Array<[number, number]>) =>
      Uint8Array.from([
        ...[0xff, 0xd8],
        ...mpfSegment(targets),
        ...[0xff, 0xef, 0, 4, 0xff, 0xd8],
        ...oneComponentFrame(w, h),
        ...sos,
        ...[0xff, 0xd9],
      ])
    const at = 2 + mpfSegment([[0, 0]]).length + 4
    assert.equal(dataJpeg(build(6000, 5000, [[at - TIFF, 0]])), null)
    assert.notEqual(dataJpeg(build(4000, 3000, [[at - TIFF, 0]])), null)
  })

  it('refuses an MPF entry with a zero or out-of-range offset, or one not at an SOI', () => {
    const small = image(16, 16)
    assert.equal(dataJpeg(mpf(small, [small], { offsets: [0] })), null)
    assert.equal(dataJpeg(mpf(small, [small], { offsets: [5_000_000] })), null)
    assert.equal(dataJpeg(mpf(small, [small], { offsets: [20] })), null)
  })

  it('refuses an image with two MPF segments', () => {
    const segment = mpfSegment([])
    const file = Uint8Array.from([
      ...[0xff, 0xd8],
      ...segment,
      ...segment,
      ...oneComponentFrame(16, 16),
      ...sos,
      ...[0xff, 0xd9],
    ])
    assert.equal(dataJpeg(file), null)
  })

  it('refuses many repeated MPF segments quickly', () => {
    const tiny = [0xff, 0xe2, 0, 6, 0x4d, 0x50, 0x46, 0]
    const segments = Uint8Array.from(
      { length: 8 * 2_000_000 },
      (_, i) => tiny[i % tiny.length],
    )
    const file = concatParts([
      Uint8Array.from([0xff, 0xd8]),
      segments,
      Uint8Array.from([...oneComponentFrame(16, 16), ...sos, 0xff, 0xd9]),
    ])
    const started = performance.now()
    assert.equal(dataJpeg(file), null)
    assert.ok(performance.now() - started < 1000)
  })

  it('refuses a second MPF entry tag', () => {
    const small = image(16, 16)
    assert.equal(dataJpeg(mpf(small, [small], { tags: 2 })), null)
  })

  it('counts an MPF image that is also found after the first EOI once', () => {
    const small = image(16, 16)
    assert.notEqual(dataJpeg(mpf(small, [small, small, small])), null)
  })

  it('leaves a thumbnail without its EOI alone, as browsers never decode it', () => {
    const thumbnail = [0xff, 0xd8, ...oneComponentFrame(160, 120), ...sos]
    const file = Uint8Array.from([
      ...[0xff, 0xd8],
      ...[
        0xff,
        0xe1,
        (thumbnail.length + 2) >> 8,
        (thumbnail.length + 2) & 255,
      ],
      ...thumbnail,
      ...oneComponentFrame(6000, 4000),
      ...sos,
      ...[0xff, 0xd9],
    ])
    assert.notEqual(dataJpeg(file), null)
  })

  it('accepts a small thumbnail inside a metadata segment, as cameras write', () => {
    const thumbnail = image(160, 120)
    const app1 = [
      ...[0xff, 0xe1],
      ...[(thumbnail.length + 2) >> 8, (thumbnail.length + 2) & 255],
    ]
    const file = Uint8Array.from([
      ...[0xff, 0xd8],
      ...app1,
      ...thumbnail,
      ...oneComponentFrame(6000, 4000),
      ...sos,
      ...[0xff, 0xd9],
    ])
    assert.notEqual(dataJpeg(file), null)
  })

  it('does not count the first image twice when metadata holds bytes that look like a JPEG start', () => {
    const app2 = [0xff, 0xe2, 0, 8, 0xff, 0xd8, 0x12, 0x34, 0x56, 0x78]
    const file = Uint8Array.from([
      ...[0xff, 0xd8],
      ...app2,
      ...oneComponentFrame(6000, 5000),
      ...sos,
      ...[0xff, 0xd9],
    ])
    assert.notEqual(dataJpeg(file), null)
  })

  it('refuses overlapping JPEG starts after the image in linear time', () => {
    const segment = [0xff, 0xe1, 0, 6, 0xff, 0xd8, 0, 0]
    const chain = Uint8Array.from(
      { length: 2_000_000 },
      (_, i) => segment[i % segment.length],
    )
    const started = performance.now()
    const file = concatParts([
      image(64, 64),
      Uint8Array.from([0xff, 0xd8]),
      chain,
    ])
    assert.equal(dataJpeg(file), null)
    assert.ok(performance.now() - started < 2_000)
  })
})

describe('animated WebP', () => {
  it('caps the frame count on its own', () => {
    assert.equal(allowed(webpAnimated(1, 1, 1000)), true)
    assert.equal(allowed(webpAnimated(1, 1, 1001)), false)
  })

  it("refuses a frame whose image sub-chunk ends before the frame's declared end", () => {
    const frame = (declaredExtra: number) => {
      const vp8l = Uint8Array.from([
        ...tag('VP8L'),
        ...[5, 0, 0, 0, 0x2f, 0, 0, 0, 0, 0],
      ])
      const size = 16 + vp8l.length + declaredExtra
      const anmf = new Uint8Array(8 + size)
      anmf.set(tag('ANMF'))
      new DataView(anmf.buffer).setUint32(4, size, true)
      anmf.set(vp8l, 24)
      return anmf
    }
    const file = (extra: number) =>
      concatParts([webpAnimated(100, 100, 0), frame(extra)])
    assert.equal(readImageSize(file(0))?.frames, 1)
    assert.equal(allowed(file(2)), false)
  })

  it('does not refuse a valid animation whose head is cut inside a frame', () => {
    const file = webpAnimated(100, 100, 50)
    for (let cut = 31; cut < file.length; cut++)
      assert.notEqual(
        readImageSize(file.subarray(0, cut))?.frames,
        Infinity,
        `cut at ${cut}`,
      )
  })

  it('refuses a full file whose last frame claims more bytes than the file has', () => {
    const file = webpAnimated(100, 100, 3)
    new DataView(file.buffer).setUint32(file.length - 38 + 4, 30 + 1000, true)
    assert.equal(checkDataImage(`data:image/webp;base64,${b64(file)}`), null)
  })

  it("refuses frames nested inside another frame's declared size", () => {
    const outer = webpAnimated(100, 100, 3)
    new DataView(outer.buffer).setUint32(12 + 18 + 4, 30 + 2 * 38, true)
    assert.equal(allowed(outer), false)
  })

  it('counts frames against the pixel limit', () => {
    assert.equal(readImageSize(webpAnimated(4000, 4000, 4))?.frames, 4)
    assert.equal(allowed(webpAnimated(4000, 4000, 4)), false)
    assert.equal(allowed(webpAnimated(1000, 1000, 4)), true)
  })
})

describe('loadCheckedImage', () => {
  const OTHER = 'https://other.example'
  const svgText = (s: string) => new TextEncoder().encode(s)
  const files: Record<string, Uint8Array> = {
    small: pngHeader(512, 512),
    huge: pngHeader(60000, 60000),
    html: svgText('<!doctype html><p>not an image</p>'),
    bigsvg: svgText(
      "<svg xmlns='http://www.w3.org/2000/svg'>" +
        ' '.repeat(300_000) +
        '</svg>',
    ),
    smallsvg: svgText(
      "<svg xmlns='http://www.w3.org/2000/svg'><script>x</script></svg>",
    ),
    svgsized: svgText(
      "<svg xmlns='http://www.w3.org/2000/svg' width='512' height='256'><rect/></svg>",
    ),
    gif: gifFile(400, 300, 1),
    hugepadded: padded(pngHeader(60000, 60000), 3_000_000),
    bigphoto: padded(jpegHeader(6000, 4000), 200_000),
    exifphoto: jpegWithMetadata(6000, 4000),
  }
  const seen: http.IncomingHttpHeaders[] = []
  const server = http.createServer((req, res) => {
    seen.push(req.headers)
    const body = files[(req.url ?? '').split('/').pop() ?? '']
    if (!body) {
      res.writeHead(404)
      return res.end()
    }
    res.writeHead(200, { 'content-type': 'application/octet-stream' })
    res.end(body)
  })
  const realFetch = globalThis.fetch
  let base = ''
  const localFetch: typeof fetch = (url, init) =>
    realFetch(String(url).replace(GATEWAY, base).replace(OTHER, base), init)
  const withFetch = async (stub: typeof fetch, run: () => Promise<void>) => {
    globalThis.fetch = stub
    try {
      await run()
    } finally {
      globalThis.fetch = localFetch
    }
  }
  const hangingFetch =
    (started: AbortSignal[]): typeof fetch =>
    (_url, init) => {
      const signal = init?.signal as AbortSignal
      started.push(signal)
      return new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () =>
          reject(new DOMException('aborted', 'AbortError')),
        ),
      )
    }
  const tick = (ms = 10) => new Promise((r) => setTimeout(r, ms))
  const at = (name: string) => `${GATEWAY}/ipfs/${CIDV0}/${name}`

  before(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    globalThis.fetch = localFetch
  })
  after(() => {
    globalThis.fetch = realFetch
    server.close()
  })

  it('returns the gateway URL itself for an image within the limits', async () => {
    for (const name of ['small', 'gif', 'bigphoto', 'exifphoto'])
      assert.equal(await loadCheckedImage(at(name)), at(name), name)
  })

  it('returns null for gateway files over the limits, SVG, non-images and missing files', async () => {
    for (const name of [
      'huge',
      'hugepadded',
      'html',
      'missing',
      'smallsvg',
      'bigsvg',
      'svgsized',
    ])
      assert.equal(await loadCheckedImage(at(name)), null, name)
  })

  it('returns a blob: copy for other hosts, including an IPFS path there', async () => {
    for (const url of [
      `${OTHER}/small`,
      `${OTHER}/exifphoto`,
      `${OTHER}/ipfs/${CIDV0}/small`,
    ]) {
      const blob = await loadCheckedImage(url)
      assert.match(String(blob), /^blob:/, url)
      if (blob) URL.revokeObjectURL(blob)
    }
  })

  it('treats a gateway URL without a valid IPFS path as another host', async () => {
    assert.equal(await loadCheckedImage(`${GATEWAY}/ipfs/../x/smallsvg`), null)
  })

  it('returns null for SVG on other hosts, oversized images and non-https URLs', async () => {
    for (const url of [
      `${OTHER}/smallsvg`,
      `${OTHER}/svgsized`,
      `${OTHER}/huge`,
      'http://other.example/small',
      'javascript:alert(1)',
      null,
    ])
      assert.equal(await loadCheckedImage(url), null, String(url))
  })

  it('runs at most four checks at once and lets a waiting check be aborted', async () => {
    const started: AbortSignal[] = []
    await withFetch(hangingFetch(started), async () => {
      const callers = Array.from({ length: 6 }, () => new AbortController())
      const results = callers.map((c, n) =>
        loadCheckedImage(`${OTHER}/hang${n}`, { signal: c.signal }),
      )
      await tick()
      assert.equal(started.length, 4)
      callers[5].abort()
      assert.equal(await results[5], null)
      callers[0].abort()
      assert.equal(started[0].aborted, true)
      assert.equal(await results[0], null)
      await tick()
      assert.equal(started.length, 5)
      for (const c of callers) c.abort()
      await Promise.all(results)
    })
  })

  it('frees every slot after aborts', async () => {
    const started: AbortSignal[] = []
    await withFetch(hangingFetch(started), async () => {
      const callers = Array.from({ length: 4 }, () => new AbortController())
      const results = callers.map((c, n) =>
        loadCheckedImage(`${OTHER}/slot${n}`, { signal: c.signal }),
      )
      await tick()
      assert.equal(started.length, 4)
      for (const c of callers) c.abort()
      await Promise.all(results)
    })
    assert.match(String(await loadCheckedImage(`${OTHER}/small`)), /^blob:/)
  })

  it('gives up on a host that never answers after 30 seconds', async () => {
    const started: AbortSignal[] = []
    await withFetch(hangingFetch(started), async () => {
      mock.timers.enable({ apis: ['setTimeout'] })
      try {
        const result = loadCheckedImage(`${OTHER}/stalled`)
        await new Promise((r) => setImmediate(r))
        mock.timers.tick(29_999)
        assert.equal(started[0]?.aborted, false)
        mock.timers.tick(1)
        assert.equal(await result, null)
        assert.equal(started[0].aborted, true)
      } finally {
        mock.timers.reset()
      }
    })
  })

  it('keeps other hosts from holding up gateway images', async () => {
    const started: AbortSignal[] = []
    const hang = hangingFetch(started)
    await withFetch(
      (url, init) =>
        new URL(String(url)).origin === OTHER
          ? hang(url, init)
          : localFetch(url, init),
      async () => {
        const callers = Array.from({ length: 4 }, () => new AbortController())
        const stalled = callers.map((c, n) =>
          loadCheckedImage(`${OTHER}/stall${n}`, { signal: c.signal }),
        )
        await tick()
        assert.equal(started.length, 4)
        assert.equal(await loadCheckedImage(at('small')), at('small'))
        for (const c of callers) c.abort()
        await Promise.all(stalled)
      },
    )
  })

  it('keeps a gateway check in its slot until it ends, and starts the 30 seconds of the next one with its slot', async () => {
    // The gateway speaks HTTP/1.1, where browsers open at most 6 connections per host: more fetches in flight would
    // wait in the browser's queue with their time running.
    const started: string[] = []
    const stalledSignals: AbortSignal[] = []
    const flush = () => new Promise((r) => setImmediate(r))
    await withFetch(
      (url, init) => {
        started.push(String(url))
        if (!String(url).includes('/stall'))
          return Promise.resolve(new Response(pngHeader(10, 10)))
        return hangingFetch(stalledSignals)(url, init)
      },
      async () => {
        mock.timers.enable({ apis: ['setTimeout'] })
        try {
          const stalled = [0, 1, 2, 3].map((n) =>
            loadCheckedImage(at(`stall${n}`)),
          )
          const next = loadCheckedImage(at('next'))
          await flush()
          mock.timers.tick(29_999)
          await flush()
          assert.equal(started.length, 4)
          mock.timers.tick(1)
          await flush()
          assert.ok(stalledSignals.every((signal) => signal.aborted))
          assert.equal(started.length, 5)
          assert.equal(await next, at('next'))
          assert.deepEqual(await Promise.all(stalled), [null, null, null, null])
        } finally {
          mock.timers.reset()
        }
      },
    )
  })

  it('stops reading once the head or the byte cap rejects the image', async () => {
    let pulled = 0
    const respond =
      (head: Uint8Array, total: number): typeof fetch =>
      async () => {
        pulled = 0
        return new Response(
          new ReadableStream<Uint8Array>({
            pull(controller) {
              const chunk =
                pulled === 0
                  ? padded(head, 1_000_000)
                  : new Uint8Array(1_000_000)
              pulled += chunk.length
              if (pulled > total) controller.close()
              else controller.enqueue(chunk)
            },
          }),
        )
      }
    await withFetch(respond(pngHeader(60000, 60000), 30_000_000), async () => {
      assert.equal(await loadCheckedImage(`${OTHER}/streamed`), null)
      assert.ok(pulled <= 2_000_000) // one chunk may be queued ahead
    })
    await withFetch(
      respond(Uint8Array.from([0xff, 0xd8]), 30_000_000),
      async () => {
        assert.equal(await loadCheckedImage(`${OTHER}/streamed`), null)
        assert.ok(pulled <= LIMITS.maxBytes + 2_000_000)
      },
    )
  })

  it('stops reading a large body that is not an image at the head check', async () => {
    let pulled = 0
    const html = new TextEncoder().encode(
      '<!doctype html>' + 'x'.repeat(999_985),
    )
    await withFetch(
      async () =>
        new Response(
          new ReadableStream<Uint8Array>({
            pull(controller) {
              pulled += html.length
              if (pulled > 30_000_000) controller.close()
              else controller.enqueue(html)
            },
          }),
        ),
      async () => {
        assert.equal(await loadCheckedImage(`${OTHER}/page`), null)
        assert.ok(pulled <= 2_000_000)
      },
    )
  })

  it('cancels the body of a rejected response', async () => {
    let cancelled = false
    await withFetch(
      async () =>
        new Response(
          new ReadableStream({
            cancel() {
              cancelled = true
            },
          }),
          { status: 500 },
        ),
      async () => {
        assert.equal(await loadCheckedImage(`${OTHER}/error`), null)
        await tick()
        assert.equal(cancelled, true)
      },
    )
  })

  it('fetches without credentials or a referrer', async () => {
    let init: RequestInit | undefined
    await withFetch(
      async (_url, options) => {
        init = options
        return new Response(pngHeader(10, 10))
      },
      async () => {
        const blob = await loadCheckedImage(`${OTHER}/small`)
        if (blob) URL.revokeObjectURL(blob)
        assert.equal(init?.credentials, 'omit')
        assert.equal(init?.referrerPolicy, 'no-referrer')
      },
    )
  })

  it('sends no Range or Referer header', async () => {
    const blob = await loadCheckedImage(`${OTHER}/small`)
    if (blob) URL.revokeObjectURL(blob)
    assert.ok(seen.length > 0)
    assert.ok(seen.every((h) => !h.range && !h.referer))
  })
})

describe('checkDataImage', () => {
  const smallPng = `data:image/png;base64,${b64(pngHeader(64, 64))}`

  it('returns a data: image within the limits', () => {
    assert.equal(checkDataImage(smallPng), smallPng)
    assert.notEqual(
      checkDataImage(`data:image/gif;base64,${b64(gifFile(400, 300, 1))}`),
      null,
    )
  })

  it('returns null for oversized, mislabelled, malformed and SVG data', () => {
    for (const value of [
      `data:image/png;base64,${b64(pngHeader(60000, 60000))}`,
      `data:text/html;base64,${b64(new TextEncoder().encode('<p>x</p>'))}`,
      `data:image/png;base64,${b64(new TextEncoder().encode('<p>x</p>'))}`,
      'data:image/png;base64,!!!',
      'https://x.example/a.png',
      `data:image/svg+xml;base64,${b64(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))}`,
      `data:image/png;base64,${'A'.repeat(30_000_000)}`,
    ])
      assert.equal(checkDataImage(value), null, value.slice(0, 40))
  })
})

describe('image structure edge cases', () => {
  const bytes = (...parts: number[][]) => Uint8Array.from(parts.flat())
  const u32 = (v: number) => [
    (v >>> 24) & 255,
    (v >>> 16) & 255,
    (v >>> 8) & 255,
    v & 255,
  ]
  const ascii = (text: string) => Array.from(text, (c) => c.charCodeAt(0))
  const chunk = (type: string, length: number, data: number[] = []) => [
    ...u32(length),
    ...ascii(type),
    ...data,
    0,
    0,
    0,
    0,
  ]
  const pngStart = [
    ...[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    ...chunk('IHDR', 13, [...u32(100), ...u32(100), 8, 6, 0, 0, 0]),
  ]
  const gif = (looping: number[]) =>
    bytes(
      [71, 73, 70, 56, 57, 97, 10, 0, 10, 0, 0, 0, 0],
      [0x21, 0xff, 11, ...ascii('NETSCAPE2.0'), ...looping],
      [0x2c, 0, 0, 0, 0, 10, 0, 10, 0, 0, 2, 2, 0x44, 1, 0, 0x3b],
    )
  const sof = (w: number, h: number) => [
    0xff,
    0xc0,
    0,
    11,
    8,
    h >> 8,
    h & 255,
    w >> 8,
    w & 255,
    3,
    0,
    0,
    0,
  ]
  const sos = [0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 0x12, 0x34]
  const jpeg = (...parts: number[][]) => [
    0xff,
    0xd8,
    ...parts.flat(),
    0xff,
    0xd9,
  ]
  const checkJpeg = (file: number[]) =>
    checkDataImage(
      `data:image/jpeg;base64,${Buffer.from(file).toString('base64')}`,
    )

  it('rejects a PNG that reaches IEND without IDAT, and keeps one whose IDAT is past the bytes read', () => {
    assert.equal(readImageSize(bytes(pngStart, chunk('IEND', 0))), null)
    assert.notEqual(
      readImageSize(
        bytes(pngStart, [...u32(100_000), ...ascii('tEXt'), 1, 2, 3]),
      ),
      null,
    )
  })

  it('rejects a GIF looping block with more than one sub-block', () => {
    assert.notEqual(readImageSize(gif([3, 1, 0, 0, 0])), null)
    assert.equal(readImageSize(gif([3, 1, 0, 0, 1, 2, 0])), null)
  })

  it('counts a JPEG stored inside a segment of an appended image', () => {
    const inner = jpeg(sof(30000, 30000), sos)
    const segment = [
      0xff,
      0xef,
      (inner.length + 2) >> 8,
      (inner.length + 2) & 255,
      ...inner,
    ]
    assert.equal(
      checkJpeg([
        ...jpeg(sof(640, 480), sos),
        ...jpeg(segment, sof(16, 16), sos),
      ]),
      null,
    )
    assert.notEqual(
      checkJpeg([
        ...jpeg(sof(640, 480), sos),
        ...jpeg([0xff, 0xef, 0, 4, 1, 2], sof(16, 16), sos),
      ]),
      null,
    )
  })
})
