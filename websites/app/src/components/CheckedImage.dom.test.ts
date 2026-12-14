import { afterEach, it } from 'node:test'
import assert from 'node:assert/strict'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import CheckedImage from './CheckedImage'

const GATEWAY_URL =
  'https://cdn.kleros.link/ipfs/QmT78zSuBmuS4z925WZfrqQ1qHaJ56DQaTfyMUF7F8ff5o/logo.png'
const OTHER_URL = 'https://other.example/logo.png'

function pngHeader(width: number, height: number) {
  const out = new Uint8Array(45)
  out.set([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82,
  ])
  new DataView(out.buffer).setUint32(16, width)
  new DataView(out.buffer).setUint32(20, height)
  out.set([0, 0, 0, 0, 73, 68, 65, 84], 33)
  return out
}

const realFetch = globalThis.fetch
const realRevoke = URL.revokeObjectURL
const serve = (bytes: Uint8Array | null) => {
  globalThis.fetch = async () =>
    bytes
      ? new Response(bytes, { status: 200 })
      : new Response(null, { status: 404 })
}
afterEach(() => {
  globalThis.fetch = realFetch
  URL.revokeObjectURL = realRevoke
})

const mount = async (url: string | null, copies = 1) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const image = (key: number) =>
    createElement(CheckedImage, {
      key,
      url,
      alt: 'logo',
      placeholder: 'loading',
      fallback: 'fallback',
    })
  await act(async () =>
    root.render(Array.from({ length: copies }, (_, key) => image(key))),
  )
  await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
  return {
    container,
    unmount: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

it('shows the gateway URL after the check passes', async () => {
  serve(pngHeader(64, 64))
  const view = await mount(GATEWAY_URL)
  assert.equal(
    view.container.querySelector('img')?.getAttribute('src'),
    GATEWAY_URL,
  )
  await view.unmount()
})

it('shows the fallback when the image is over the limits or missing', async () => {
  serve(pngHeader(60000, 60000))
  const huge = await mount(GATEWAY_URL)
  assert.equal(huge.container.querySelector('img'), null)
  assert.equal(huge.container.textContent, 'fallback')
  await huge.unmount()

  serve(null)
  const missing = await mount(OTHER_URL)
  assert.equal(missing.container.textContent, 'fallback')
  await missing.unmount()
})

it('shows the fallback without fetching when there is no URL', async () => {
  let fetched = false
  globalThis.fetch = async () => {
    fetched = true
    return new Response(null, { status: 404 })
  }
  const view = await mount(null)
  assert.equal(view.container.textContent, 'fallback')
  assert.equal(fetched, false)
  await view.unmount()
})

it('revokes the blob: URL of another host when it unmounts', async () => {
  serve(pngHeader(64, 64))
  const revoked: string[] = []
  URL.revokeObjectURL = (url: string) => {
    revoked.push(url)
    realRevoke(url)
  }
  const view = await mount(OTHER_URL)
  const src = view.container.querySelector('img')?.getAttribute('src') ?? ''
  assert.match(src, /^blob:/)
  await view.unmount()
  assert.deepEqual(revoked, [src])
})

it('aborts the check when the image unmounts before it finishes', async () => {
  let signal: AbortSignal | undefined
  globalThis.fetch = (_url, init) => {
    signal = init?.signal ?? undefined
    return new Promise((_resolve, reject) =>
      signal?.addEventListener('abort', () => reject(new Error('aborted'))),
    )
  }
  const view = await mount(GATEWAY_URL)
  assert.equal(view.container.textContent, 'loading')
  assert.equal(signal?.aborted, false)
  await view.unmount()
  assert.equal(signal?.aborted, true)
})

it('shares one check between images of the same URL', async () => {
  let fetches = 0
  globalThis.fetch = async () => {
    fetches++
    return new Response(pngHeader(64, 64), { status: 200 })
  }
  const view = await mount(OTHER_URL, 3)
  const sources = [...view.container.querySelectorAll('img')].map((img) =>
    img.getAttribute('src'),
  )
  assert.equal(fetches, 1)
  assert.equal(sources.length, 3)
  assert.equal(new Set(sources).size, 1)
  await view.unmount()
})

it('shows the fallback when the browser cannot decode the checked image', async () => {
  serve(pngHeader(64, 64))
  const view = await mount(GATEWAY_URL)
  const img = view.container.querySelector('img')
  assert.ok(img)
  await act(async () => {
    img.dispatchEvent(new window.Event('error'))
  })
  assert.equal(view.container.querySelector('img'), null)
  assert.equal(view.container.textContent, 'fallback')
  await view.unmount()
})
