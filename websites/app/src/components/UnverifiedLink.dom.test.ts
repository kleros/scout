import { afterEach, it } from 'node:test'
import assert from 'node:assert/strict'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import UnverifiedLink from './UnverifiedLink'

const realConfirm = window.confirm
const realOpen = window.open
afterEach(() => {
  window.confirm = realConfirm
  window.open = realOpen
})

const stubDialog = (answer: boolean) => {
  const calls = { confirm: [] as string[], open: [] as unknown[][] }
  window.confirm = (message?: string) => {
    calls.confirm.push(message ?? '')
    return answer
  }
  window.open = (...args: unknown[]) => {
    calls.open.push(args)
    return null
  }
  return calls
}

const mount = async (value: unknown, label?: string) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const show = root.render.bind(root)
  await act(async () => show(createElement(UnverifiedLink, { value, label })))
  return {
    container,
    unmount: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

it('opens an https link on another host only after the user confirms', async () => {
  const view = await mount('https://files.example/report.pdf')
  assert.equal(view.container.querySelector('a'), null)
  const button = view.container.querySelector('button')
  assert.ok(button)

  const declined = stubDialog(false)
  await act(async () => button.click())
  assert.match(declined.confirm[0], /files\.example/)
  assert.deepEqual(declined.open, [])

  const accepted = stubDialog(true)
  await act(async () => button.click())
  assert.deepEqual(accepted.open, [
    ['https://files.example/report.pdf', '_blank', 'noopener,noreferrer'],
  ])
  await view.unmount()
})

it('opens the host the confirmation names, even for a URL written without slashes', async () => {
  const view = await mount('https:evil.example/x')
  const accepted = stubDialog(true)
  await act(async () => view.container.querySelector('button')?.click())
  assert.match(accepted.confirm[0], /on evil\.example,/)
  assert.deepEqual(accepted.open, [
    ['https://evil.example/x', '_blank', 'noopener,noreferrer'],
  ])
  await view.unmount()
})

const buttons = (container: HTMLElement) =>
  [...container.querySelectorAll('button')].map((b) => b.textContent)

const attributesHold = (container: HTMLElement, text: string) =>
  [...container.querySelectorAll('*')].some((element) =>
    [...element.attributes].some((attribute) => attribute.value.includes(text)),
  )

it('shows any other value as plain text with no link, and a button to copy it', async () => {
  const values = [
    'javascript:alert(1)',
    'http://files.example/report.pdf',
    'https://cdn.kleros.link/ipfs/not-a-cid/report.pdf',
    '/ipfs/not-a-cid',
    'https://user:secret@files.example/report.pdf',
    'https://cdn.kleros.link@evil.example/report.pdf',
  ]
  for (const value of values) {
    const view = await mount(value)
    assert.equal(view.container.querySelector('a, [href]'), null)
    assert.deepEqual(buttons(view.container), ['Copy link'])
    assert.equal(
      view.container.textContent,
      `Link could not be verified: ${value}Copy link`,
    )
    await view.unmount()
  }
})

it('names the document when a label is given', async () => {
  const view = await mount('/ipfs/not-a-cid', 'Policy')
  assert.equal(
    view.container.textContent,
    'Policy (link could not be verified: /ipfs/not-a-cid)Copy link',
  )
  await view.unmount()
})

it('shows the first 120 characters of a long value, and up to 10,000 when expanded', async () => {
  const value = `ar://${'a'.repeat(20_000)}`
  const view = await mount(value, 'Attached file')
  const text = view.container.querySelector('span')
  assert.equal(
    text?.firstChild?.textContent,
    `Attached file (link could not be verified: ${value.slice(0, 120)}…)`,
  )
  assert.deepEqual(buttons(view.container), ['Show full link', 'Copy link'])
  assert.equal(attributesHold(view.container, value.slice(0, 40)), false)

  const show = [...view.container.querySelectorAll('button')].find(
    (b) => b.textContent === 'Show full link',
  )
  await act(async () => show?.click())
  assert.equal(
    text?.firstChild?.textContent,
    `Attached file (link could not be verified: ${value.slice(0, 10_000)}…)`,
  )
  assert.deepEqual(buttons(view.container), ['Copy link'])
  assert.equal(attributesHold(view.container, value.slice(0, 40)), false)
  await view.unmount()
})

it('copies the exact stored value, whitespace included', async () => {
  const copied: string[] = []
  const realClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (text: string) => void copied.push(text) },
  })
  try {
    const value = `  ar://${'b'.repeat(500)}  `
    const view = await mount(value)
    const copy = [...view.container.querySelectorAll('button')].find(
      (b) => b.textContent === 'Copy link',
    )
    await act(async () => copy?.click())
    assert.deepEqual(copied, [value])
    assert.equal(attributesHold(view.container, 'b'.repeat(40)), false)
    await view.unmount()
  } finally {
    if (realClipboard) Object.defineProperty(navigator, 'clipboard', realClipboard)
    else delete (navigator as { clipboard?: unknown }).clipboard
  }
})

it('collapses again when the value changes', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const show = root.render.bind(root)
  const first = `ar://${'a'.repeat(500)}`
  const second = `ar://${'c'.repeat(500)}`
  await act(async () => show(createElement(UnverifiedLink, { value: first })))
  await act(async () =>
    [...container.querySelectorAll('button')]
      .find((b) => b.textContent === 'Show full link')
      ?.click(),
  )
  assert.deepEqual(buttons(container), ['Copy link'])
  await act(async () => show(createElement(UnverifiedLink, { value: second })))
  assert.deepEqual(buttons(container), ['Show full link', 'Copy link'])
  await act(async () => root.unmount())
  container.remove()
})

it('keeps the https value out of every attribute', async () => {
  const value = `https://files.example/${'d'.repeat(5000)}`
  const view = await mount(value)
  assert.equal(attributesHold(view.container, 'd'.repeat(40)), false)
  assert.equal(view.container.textContent, 'Open link on files.example')
  await view.unmount()
})

it('renders nothing for an empty value or a value that is not a string', async () => {
  for (const value of ['', '   ', null, undefined, 5, {}, ['/ipfs/x']]) {
    const view = await mount(value)
    assert.equal(view.container.innerHTML, '')
    await view.unmount()
  }
})
