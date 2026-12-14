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

const fetched: string[] = []
const mount = async (
  url: string | null,
  showFileLink?: boolean,
  value = url ?? '',
) => {
  fetched.length = 0
  globalThis.fetch = async (input) => {
    fetched.push(String(input))
    return new Response(null, { status: 404 })
  }
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const show = root.render.bind(root)
  const image = createElement(ItemImage, {
    url,
    value,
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

it('shows "Image not previewed" in a box of the image size when the image fails', async () => {
  const view = await mount(URL_ON_GATEWAY)
  assert.equal(view.container.querySelector('img'), null)
  assert.equal(view.container.textContent, 'Image not previewed')
  const box = window.getComputedStyle(
    view.container.firstElementChild as Element,
  )
  assert.equal(box.minWidth, '240px')
  assert.equal(box.height, '140px')
  assert.equal(view.container.querySelector('a, button'), null)
  await view.unmount()
})

it('shows "-" for a stored value that is not a string', async () => {
  for (const value of [5, {}, null]) {
    const view = await mount(null, true, value as unknown as string)
    assert.equal(view.container.textContent, '-')
    await view.unmount()
  }
})

it('shows "-" when there is no stored value', async () => {
  const view = await mount(null, true)
  assert.equal(view.container.textContent, '-')
  assert.equal(view.container.querySelector('a, button'), null)
  await view.unmount()
})

it('does not load a value on another host, and links it behind the confirmation', async () => {
  const calls: unknown[][] = []
  window.confirm = (message?: string) => {
    calls.push(['confirm', message])
    return true
  }
  window.open = (...args: unknown[]) => {
    calls.push(['open', ...args])
    return null
  }
  const view = await mount(null, true, 'https://other.example/logo.png')
  assert.deepEqual(fetched, [])
  assert.equal(view.container.querySelector('img'), null)
  assert.equal(
    view.container.textContent,
    'Image not previewed hereOpen in a new tab',
  )
  await act(async () => view.container.querySelector('button')?.click())
  assert.deepEqual(calls, [
    ['confirm', 'This opens a file on other.example, outside Scout. Continue?'],
    ['open', 'https://other.example/logo.png', '_blank', 'noopener,noreferrer'],
  ])
  await view.unmount()

  const row = await mount(null, false, 'ar://not-on-the-gateway')
  assert.deepEqual(fetched, [])
  assert.equal(row.container.textContent, 'Image not previewed')
  await row.unmount()
})

it('shows the details card with a plain gateway link when showFileLink is set', async () => {
  const calls: unknown[][] = []
  window.confirm = (message?: string) => {
    calls.push(['confirm', message])
    return true
  }
  window.open = (...args: unknown[]) => {
    calls.push(['open', ...args])
    return null
  }
  const view = await mount(URL_ON_GATEWAY, true)
  view.container.addEventListener('click', (event) => event.preventDefault())
  assert.equal(
    view.container.textContent,
    'Image not previewed hereOpen in a new tab',
  )
  assert.equal(view.container.querySelector('button'), null)
  const link = view.container.querySelector('a')
  assert.equal(link?.getAttribute('href'), URL_ON_GATEWAY)
  assert.equal(link?.getAttribute('target'), '_blank')
  assert.equal(link?.getAttribute('rel'), 'noopener noreferrer')
  await act(async () => link?.click())
  assert.deepEqual(calls, [])
  await view.unmount()
})
