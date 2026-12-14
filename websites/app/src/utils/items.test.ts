import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { getItemThumbnailUrl, getItemThumbnailValue, registryMap } from './items'

const CIDV0 = 'QmT78zSuBmuS4z925WZfrqQ1qHaJ56DQaTfyMUF7F8ff5o'
const token = (value: unknown) => ({
  registryAddress: registryMap['tokens'],
  props: [{ label: 'Logo', value: value as string }],
})
const proof = (value: unknown) => ({
  registryAddress: registryMap['cdn'],
  props: [{ label: 'Visual proof', value: value as string }],
})

describe('getItemThumbnailUrl', () => {
  it('returns only a URL on the Kleros gateway, whatever host the stored value names', () => {
    for (const value of [
      `/ipfs/${CIDV0}/logo.png`,
      `ipfs://${CIDV0}`,
      `https://ipfs.io/ipfs/${CIDV0}/logo.png`,
      `https://evil.example/ipfs/${CIDV0}/logo.png`,
      'https://evil.example/logo.png',
      'http://evil.example/logo.png',
      'data:image/png;base64,AAAA',
      `https://user:secret@cdn.kleros.link/ipfs/${CIDV0}/logo.png`,
    ])
      for (const item of [token(value), proof(value)]) {
        const url = getItemThumbnailUrl(item)
        if (url !== null)
          assert.equal(new URL(url).origin, 'https://cdn.kleros.link', value)
      }
    assert.equal(getItemThumbnailUrl(token('https://evil.example/logo.png')), null)
  })

  it('reads a stored value that is not a string as empty', () => {
    for (const value of [5, {}, ['/ipfs/x'], null]) {
      assert.equal(getItemThumbnailValue(token(value)), '')
      assert.equal(getItemThumbnailUrl(token(value)), null)
    }
  })
})
