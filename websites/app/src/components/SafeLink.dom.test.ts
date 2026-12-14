import { it } from 'node:test'
import assert from 'node:assert/strict'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import SafeLink from './SafeLink'

it('keeps a refused value out of every attribute', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const show = root.render.bind(root)
  const url = `javascript:${'x'.repeat(5000)}`
  await act(async () => show(createElement(SafeLink, { url }, 'Website')))
  assert.equal(container.querySelector('a, [href]'), null)
  const span = container.querySelector('span')
  assert.equal(
    span?.getAttribute('title'),
    'This link was flagged as unsafe and has been disabled',
  )
  const attributes = [...container.querySelectorAll('*')].flatMap((element) =>
    [...element.attributes].map((attribute) => attribute.value),
  )
  assert.equal(attributes.some((value) => value.includes('xxxxxxxx')), false)
  await act(async () => root.unmount())
  container.remove()
})
