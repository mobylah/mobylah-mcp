import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { verifyReceipt } from '../examples/receipts/verify.mjs'

const hash = data => createHash('sha256').update(data).digest('hex')
const csv = Buffer.from('document,page,words,reading_seconds,words_per_minute,verified_readings\r\nPerseverance.pdf,1,4,2,220,2\r\n')
const txt = Buffer.from('A short test document.')
for (const readers of [0, 1, 2]) {
  test('check receipt with ' + readers + ' community readers and detect changed files or charges', () => {
    const charged = 500 + readers * 1000
    const r = { version: '1.52', chainId: 4663, app: 'Reading Ledger',
      token: '0xeb21d3e922f1b72f33b3a9a591d3df6696dca6e8', currency: 'MOBYLAH',
      deposit: 10000, maximumHold: 2500, externalPayouts: false, withdrawable: false,
      charged, creator: 500, community: readers * 1000, reserve: 0, verifiedReadings: 2,
      reserveReaders: 2 - readers, communityReaders: readers, released: 2500 - charged,
      remaining: 10000 - charged, document: 'Perseverance.pdf', page: 1, words: 4, seconds: 2,
      reportSha256: hash(csv), ocrSha256: hash(txt) }
    assert.equal(verifyReceipt(r, csv, txt).charged, charged)
    assert.throws(() => verifyReceipt({ ...r, charged: charged + 1 }, csv, txt))
    assert.throws(() => verifyReceipt({ ...r, remaining: 10000 }, csv, txt))
    assert.throws(() => verifyReceipt(r, csv, Buffer.from('changed')))
    assert.throws(() => verifyReceipt(r, txt, txt))
  })
}
