import { it } from 'node:test'
import assert from 'node:assert/strict'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from 'styled-components'
import type { CheckResult } from 'utils/checks'
import { ChecksPanel } from '.'

it('shows a duplicate note above what is pending, and no passed checks', async () => {
  const check = (id: string, outcome: CheckResult['outcome']): CheckResult => ({
    id,
    outcome,
    severity: 'violation',
    title: id,
  })
  const container = document.createElement('div')
  const root = createRoot(container)
  await act(async () =>
    root.render(
      createElement(
        ThemeProvider,
        { theme: {} },
        createElement(ChecksPanel, {
          results: [
            check('address', 'pass'),
            check('fields', 'pending'),
            check('duplicate', 'note'),
          ],
          checking: false,
        }),
      ),
    ),
  )
  const rows = [...container.querySelectorAll('li')]
  assert.deepEqual(
    rows.map((row) => row.lastElementChild?.textContent),
    ['Note: duplicate', 'Pending: fields'],
  )
  assert.equal(rows[0].querySelector('[aria-hidden]')?.textContent, 'i')
  assert.doesNotMatch(container.textContent ?? '', /address|passed|✓/i)
  assert.match(container.textContent ?? '', /a helper, not a guarantee/i)
  await act(async () => root.unmount())
})
