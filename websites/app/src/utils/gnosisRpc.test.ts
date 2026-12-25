import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readGnosis } from './gnosisRpc'

const urls = ['https://one.example', 'https://two.example']

test('the first endpoint that answers is used', async () => {
  let reads = 0
  const value = await readGnosis(async () => ++reads, urls)
  assert.equal(value, 1)
  assert.equal(reads, 1)
})

test('a failing endpoint is followed by the next one', async () => {
  let reads = 0
  const value = await readGnosis(async () => {
    reads += 1
    if (reads === 1) throw new Error('down')
    return 'read'
  }, urls)
  assert.equal(value, 'read')
  assert.equal(reads, 2)
})

test('a stalled endpoint is abandoned', async () => {
  let reads = 0
  const value = await readGnosis(
    () =>
      ++reads === 1
        ? new Promise<string>(() => undefined)
        : Promise.resolve('read'),
    urls,
    20,
  )
  assert.equal(value, 'read')
})

test('the last error is thrown when every endpoint fails', async () => {
  let reads = 0
  await assert.rejects(
    readGnosis(async () => {
      reads += 1
      throw new Error(`down ${reads}`)
    }, urls),
    /down 2/,
  )
})
