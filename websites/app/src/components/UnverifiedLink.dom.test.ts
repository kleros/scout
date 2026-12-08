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

const mount = async (value: string | null | undefined, label?: string) => {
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

it('shows any other value as plain text with no link', async () => {
  const values = [
    'javascript:alert(1)',
    'http://files.example/report.pdf',
    'https://cdn.kleros.link/ipfs/not-a-cid/report.pdf',
    '/ipfs/not-a-cid',
  ]
  for (const value of values) {
    const view = await mount(value)
    assert.equal(view.container.querySelector('a'), null)
    assert.equal(view.container.querySelector('button'), null)
    assert.equal(
      view.container.textContent,
      `Link could not be verified: ${value}`,
    )
    await view.unmount()
  }
})

it('names the document when a label is given', async () => {
  const view = await mount('/ipfs/not-a-cid', 'Policy')
  assert.equal(
    view.container.textContent,
    'Policy (link could not be verified: /ipfs/not-a-cid)',
  )
  await view.unmount()
})

it('renders nothing for an empty value', async () => {
  for (const value of ['', '   ', null, undefined]) {
    const view = await mount(value)
    assert.equal(view.container.innerHTML, '')
    await view.unmount()
  }
})
