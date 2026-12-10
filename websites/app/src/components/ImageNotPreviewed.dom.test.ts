import { afterEach, it } from 'node:test'
import assert from 'node:assert/strict'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { ImageNotPreviewed, ImageNotPreviewedCard } from './ImageNotPreviewed'

const realConfirm = window.confirm
const realOpen = window.open
afterEach(() => {
  window.confirm = realConfirm
  window.open = realOpen
})

const mount = async (element: ReturnType<typeof createElement>) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const show = root.render.bind(root)
  await act(async () => show(element))
  return {
    container,
    unmount: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

it('labels a list slot with text, and a slot of 32 px or less with a named icon', async () => {
  const large = await mount(
    createElement(ImageNotPreviewed, { width: 100, height: 100 }),
  )
  assert.equal(large.container.textContent, 'Image not previewed')
  assert.equal(large.container.querySelector('a, button'), null)
  await large.unmount()

  for (const size of [18, 32]) {
    const small = await mount(
      createElement(ImageNotPreviewed, { width: size, height: size }),
    )
    const icon = small.container.firstElementChild as HTMLElement
    const label = 'Image not previewed, open the item to view it'
    assert.equal(icon.getAttribute('role'), 'img')
    assert.equal(icon.getAttribute('aria-label'), label)
    assert.equal(icon.getAttribute('title'), label)
    assert.equal(window.getComputedStyle(icon).height, `${size}px`)
    assert.ok(icon.querySelector('svg'))
    assert.equal(small.container.textContent, '')
    assert.equal(small.container.querySelector('a, button'), null)
    await small.unmount()
  }
})

it('opens a file on another https host only after the user confirms', async () => {
  const url = 'https://arweave.net/abc/logo.png'
  const view = await mount(
    createElement(ImageNotPreviewedCard, { url, width: 100, height: 100 }),
  )
  assert.equal(view.container.querySelector('a'), null)
  const button = view.container.querySelector('button')
  assert.equal(button?.textContent, 'Open in a new tab')

  const confirms: string[] = []
  const opened: unknown[][] = []
  window.open = (...args: unknown[]) => {
    opened.push(args)
    return null
  }
  window.confirm = (message?: string) => {
    confirms.push(message ?? '')
    return false
  }
  await act(async () => button?.click())
  assert.match(confirms[0], /arweave\.net/)
  assert.deepEqual(opened, [])

  window.confirm = () => true
  await act(async () => button?.click())
  assert.deepEqual(opened, [[url, '_blank', 'noopener,noreferrer']])
  await view.unmount()
})

it('shows any other value as text with no link, through the shared unverified-link text', async () => {
  for (const url of [
    'http://files.example/logo.png',
    'https://cdn.kleros.link/ipfs/not-a-cid/logo.png',
    'https://user:secret@files.example/logo.png',
  ]) {
    const view = await mount(
      createElement(ImageNotPreviewedCard, { url, width: 100, height: 100 }),
    )
    assert.equal(view.container.querySelector('a, [href]'), null)
    assert.equal(
      view.container.textContent,
      `Image not previewed hereLink could not be verified: ${url}Copy link`,
    )
    await view.unmount()
  }
})

it('shows at most the first 120 characters of a long value, in no attribute', async () => {
  const url = `data:image/svg+xml,${'a'.repeat(1024 * 1024)}`
  const view = await mount(
    createElement(ImageNotPreviewedCard, { url, width: 100, height: 100 }),
  )
  assert.equal(view.container.querySelector('a, [href]'), null)
  assert.equal(
    view.container.textContent,
    `Image not previewed hereLink could not be verified: ${url.slice(0, 120)}…Show full linkCopy link`,
  )
  assert.ok(view.container.innerHTML.length < 2000)
  await view.unmount()
})
