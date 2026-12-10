import { afterEach, it } from 'node:test'
import assert from 'node:assert/strict'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import AttachmentPreview from './AttachmentPreview'

const FILE =
  'https://cdn.kleros.link/ipfs/QmT78zSuBmuS4z925WZfrqQ1qHaJ56DQaTfyMUF7F8ff5o/file'

const png = (width: number, height: number) => {
  const out = new Uint8Array(8 + 25 + 12)
  out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const view = new DataView(out.buffer)
  view.setUint32(8, 13)
  out.set(
    [...'IHDR'].map((c) => c.charCodeAt(0)),
    12,
  )
  view.setUint32(16, width)
  view.setUint32(20, height)
  out.set([8, 2, 0, 0, 0], 24)
  out.set(
    [...'IDAT'].map((c) => c.charCodeAt(0)),
    33 + 4,
  )
  return out
}

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const mount = async (type: string | Error, body: Uint8Array, status = 200) => {
  const requests: string[] = []
  globalThis.fetch = async (input, init) => {
    requests.push(init?.method ?? 'GET')
    if (init?.method === 'HEAD') {
      if (type instanceof Error) throw type
      return new Response(null, { status, headers: { 'content-type': type } })
    }
    return new Response(body)
  }
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const show = root.render.bind(root)
  await act(async () => {
    show(
      createElement(AttachmentPreview, {
        url: FILE,
        loading: 'loading',
        viewer: createElement('p', null, 'viewer'),
      }),
    )
    await new Promise((resolve) => setTimeout(resolve, 50))
  })
  return {
    container,
    requests,
    unmount: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

it('shows an image attachment only after the size check passes', async () => {
  const view = await mount('image/png; charset=binary', png(10, 10))
  assert.equal(view.container.querySelector('img')?.getAttribute('src'), FILE)
  assert.equal(view.container.textContent, '')
  assert.deepEqual(view.requests, ['HEAD', 'GET'])
  await view.unmount()
})

it('does not hand an image the check refuses to the file viewer', async () => {
  for (const [type, body] of [
    ['image/png', png(60000, 60000)],
    [
      'image/svg+xml',
      new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    ],
    ['image/bmp', new Uint8Array([0x42, 0x4d, 0, 0])],
  ] as const) {
    const view = await mount(type, body)
    assert.equal(view.container.querySelector('img'), null, type)
    assert.equal(
      view.container.textContent,
      'Image not previewed hereOpen in a new tab',
      type,
    )
    assert.equal(view.container.querySelector('a')?.getAttribute('href'), FILE)
    await view.unmount()
  }
})

it('only links a file whose type the HEAD request did not give', async () => {
  for (const type of ['', new Error('offline')]) {
    const view = await mount(type, png(10, 10))
    assert.equal(view.container.querySelector('img'), null, String(type))
    assert.equal(
      view.container.textContent,
      'Image not previewed hereOpen in a new tab',
      String(type),
    )
    assert.deepEqual(view.requests, ['HEAD'])
    await view.unmount()
  }
})

it('only links a file whose HEAD request answers with an error page', async () => {
  // The gateway answers a file it cannot find with a 504 text/plain page.
  const view = await mount('text/plain', png(10, 10), 504)
  assert.equal(view.container.querySelector('img'), null)
  assert.equal(
    view.container.textContent,
    'Image not previewed hereOpen in a new tab',
  )
  assert.deepEqual(view.requests, ['HEAD'])
  await view.unmount()
})

it('gives every other file to the viewer without fetching it', async () => {
  for (const type of ['application/pdf', 'text/markdown']) {
    const view = await mount(type, png(10, 10))
    assert.equal(view.container.textContent, 'viewer', String(type))
    assert.deepEqual(view.requests, ['HEAD'])
    await view.unmount()
  }
})
