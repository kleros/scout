import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { formatDollars, openPrize, xdaiPrice } from './openPrize'

const XDAI = 10n ** 18n
const NOW = 1_000_000
const row = (registryAddress: string, age: number, deposit?: string) => ({
  registryAddress,
  latestRequestSubmissionTime: String(NOW - age),
  requests: [{ deposit }],
})
const xdai = (amount: number) => (BigInt(amount) * XDAI).toString()

describe('openPrize', () => {
  it('sums the deposits of the requests still inside their period', () => {
    assert.deepEqual(
      openPrize(
        [
          row('a', 10, xdai(30)),
          row('b', 150, xdai(50)),
          row('a', 101, xdai(30)),
        ],
        { a: 100, b: 200 },
        NOW,
      ),
      { count: 2, wei: 80n * XDAI },
    )
  })

  it('says nothing rather than a part: an unknown period or deposit', () => {
    const open = [row('a', 10, xdai(30)), row('b', 10, xdai(30))]
    assert.equal(openPrize(open, { a: 100, b: null }, NOW), undefined)
    assert.equal(openPrize([row('a', 10)], { a: 100 }, NOW), undefined)
  })
})

describe('the dollars', () => {
  it('come from a current answer only', () => {
    assert.equal(xdaiPrice(99_950_000n, BigInt(NOW - 50_000), NOW), 0.9995)
    assert.equal(xdaiPrice(99_950_000n, BigInt(NOW - 90_000), NOW), undefined)
    assert.equal(xdaiPrice(0n, BigInt(NOW), NOW), undefined)
  })

  it('are whole from a hundred up, with cents below', () => {
    assert.equal(formatDollars(10_740n * XDAI, 0.9995), '≈$10,735')
    assert.equal(formatDollars(30n * XDAI, 1), '≈$30.00')
  })
})
