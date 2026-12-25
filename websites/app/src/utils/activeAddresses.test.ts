import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  addressPieces,
  matchAddresses,
  readActiveAddresses,
} from './activeAddresses'

const A = `0x5512${'a'.repeat(32)}9a2b`
const B = `0x77${'c'.repeat(34)}5512`
const C = `0x88${'d'.repeat(10)}5512${'d'.repeat(24)}`
const people = [C, B, A].map((address, i) => ({ address, at: 100 - i }))
const found = (typed: string) =>
  matchAddresses(typed, people)?.map(({ address }) => address)

describe('readActiveAddresses', () => {
  it('has each address once, at its latest act, the latest first', () => {
    assert.deepEqual(
      readActiveAddresses({
        requests: [
          { requester: A, submissionTime: '10' },
          { requester: B, submissionTime: '20' },
        ],
        challenges: [
          {
            challenger: A.toUpperCase().replace('0X', '0x'),
            challengeTime: '30',
          },
          { challenger: null, challengeTime: null },
          { challenger: `0x${'0'.repeat(40)}`, challengeTime: '40' },
        ],
      }),
      [
        { address: A, at: 30 },
        { address: B, at: 20 },
      ],
    )
  })
})

describe('matchAddresses', () => {
  it('finds any part: starts first, then ends, then the middle', () => {
    assert.deepEqual(found('5512'), [A, B, C])
    assert.deepEqual(found(' 0x5512 '), [A, B, C])
    assert.deepEqual(found('9A2B'), [A])
    assert.deepEqual(found('123456'), [])
  })

  it('lists everybody, the latest first, until there is a part to match', () => {
    assert.deepEqual(found('0'), [C, B, A])
    assert.deepEqual(found('0x'), [C, B, A])
  })

  it('takes the short form, with either ellipsis', () => {
    assert.deepEqual(found('0x5512…9a2b'), [A])
    assert.deepEqual(found('0x5512...9A2B'), [A])
  })

  it('leaves names and nothing at all alone', () => {
    assert.equal(found(''), undefined)
    assert.equal(matchAddresses('vitalik.eth', people), null)
  })
})

describe('addressPieces', () => {
  const draw = (address: string, typed: string, short: boolean) =>
    addressPieces(
      address,
      matchAddresses(typed, [{ address, at: 0 }])![0].marks,
      short,
    )
      .map(({ text, marked }) => (marked ? `[${text}]` : text))
      .join('')

  it('marks what was typed', () => {
    assert.equal(draw(A, '5512', false), `0x[5512]${A.slice(6)}`)
  })

  it('keeps the ends and the typed part when short', () => {
    assert.equal(draw(A, '5512', true), '0x[5512]…9a2b')
    assert.equal(draw(C, '5512', true), '0x88dd…[5512]…dddd')
    assert.equal(draw(B, '0x', true), '0x77cc…5512')
  })
})
