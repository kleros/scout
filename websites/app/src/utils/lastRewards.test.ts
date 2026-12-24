import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { monthName, readRewardsFile } from './lastRewards'
import { groupEntries } from './groupEntries'
import { listReaders } from './listReaders'
import { GraphItem, registryMap } from './items'

const PNK = 10n ** 18n
const row = (registry: string, amount: bigint) => ({
  registry,
  amount: amount.toString(),
})

describe('readRewardsFile', () => {
  const file = {
    period: { label: '2026-11' },
    totals: { total: (9n * PNK).toString(), recipientCount: 2 },
    entryCounts: { total: 5 },
    recipients: {
      a: {
        submissions: [row('Address Tags', 2n * PNK - 1n), row('Domains', PNK)],
        removals: [row('Address Tags', PNK)],
      },
      b: {
        atq: [row('atq', 4n * PNK), row('A list Scout lacks', PNK)],
        submissions: [{ registry: 'Domains', amount: 'x' }],
      },
    },
  }

  it('adds up each list, whatever the payment was for', () => {
    assert.deepEqual(readRewardsFile(file), {
      month: '2026-11',
      paid: 9,
      people: 2,
      entries: 5,
      lists: { 'single-tags': 3, cdn: 1, 'tags-queries': 4 },
    })
  })

  it('refuses a file it does not know', () => {
    assert.throws(() => readRewardsFile({ ...file, totals: undefined }))
  })

  it('names the month', () => {
    assert.equal(monthName('2026-11'), 'November 2026')
    assert.equal(monthName('2026-11', false), 'November')
  })
})

describe('groupEntries', () => {
  const tag = (id: string, name: string, more: object = {}) =>
    ({
      id,
      registryAddress: registryMap['single-tags'],
      status: 'RegistrationRequested',
      props: [
        { label: 'Public Name Tag', value: name },
        { label: 'Project Name', value: 'Morpho' },
      ],
      requests: [{ requester: '0xa' }],
      ...more,
    }) as unknown as GraphItem

  it('takes one person’s entries of one name together, and nothing else', () => {
    const groups = groupEntries([
      tag('1', 'VaultV2'),
      tag('2', 'Adapter'),
      tag('3', 'vaultv2'),
      tag('4', 'VaultV2', { requests: [{ requester: '0xb' }] }),
      tag('5', 'VaultV2', { status: 'ClearingRequested' }),
    ])
    assert.deepEqual(
      groups.map(({ item, count }) => [item.id, count]),
      [
        ['1', 2],
        ['2', 1],
        ['4', 1],
        ['5', 1],
      ],
    )
  })
})

describe('listReaders', () => {
  it('names lists Scout has, each reader with a public source', () => {
    for (const [key, readers] of Object.entries(listReaders)) {
      assert.ok(registryMap[key])
      for (const { source } of readers) assert.match(source, /^https:\/\//)
    }
  })
})
