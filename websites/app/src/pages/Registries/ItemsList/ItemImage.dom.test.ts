import { afterEach, it } from 'node:test'
import assert from 'node:assert/strict'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import ItemImage from './ItemImage'

const URL_ON_GATEWAY =
  'https://cdn.kleros.link/ipfs/QmT78zSuBmuS4z925WZfrqQ1qHaJ56DQaTfyMUF7F8ff5o/proof.png'

const realFetch = globalThis.fetch
const realConfirm = window.confirm
const realOpen = window.open
afterEach(() => {
  globalThis.fetch = realFetch
  window.confirm = realConfirm
  window.open = realOpen
})

const mount = async (url: string | null, showFileLink?: boolean) => {
  globalThis.fetch = async () => new Response(null, { status: 404 })
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const show = root.render.bind(root)
  const image = createElement(ItemImage, {
    url,
    alt: 'Visual proof',
    placeholder: 'loading',
    fallbackWidth: 240,
    fallbackHeight: 140,
    showFileLink,
  })
  await act(async () => {
    show(image)
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
  return {
    container,
    unmount: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

it('shows "-" in a box of the image size when the image fails', async () => {
  const view = await mount(URL_ON_GATEWAY)
  assert.equal(view.container.querySelector('img'), null)
  assert.equal(view.container.textContent, '-')
  const box = window.getComputedStyle(
    view.container.firstElementChild as Element,
  )
  assert.equal(box.minWidth, '240px')
  assert.equal(box.height, '140px')
  assert.equal(view.container.querySelector('button'), null)
  await view.unmount()
})

it('shows "-" when the value is not a usable URL', async () => {
  const view = await mount(null, true)
  assert.equal(view.container.textContent, '-')
  assert.equal(view.container.querySelector('button'), null)
  await view.unmount()
})

it('opens the failed file only through the confirmation when showFileLink is set', async () => {
  const view = await mount(URL_ON_GATEWAY, true)
  assert.equal(view.container.querySelector('a'), null)
  const link = view.container.querySelector('button')
  assert.equal(link?.textContent, 'Open file')

  const opened: unknown[][] = []
  window.open = (...args: unknown[]) => {
    opened.push(args)
    return null
  }
  window.confirm = () => false
  await act(async () => link?.click())
  assert.deepEqual(opened, [])

  window.confirm = () => true
  await act(async () => link?.click())
  assert.deepEqual(opened, [[URL_ON_GATEWAY, '_blank', 'noopener,noreferrer']])
  await view.unmount()
})
