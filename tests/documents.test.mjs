import test from 'node:test'
import assert from 'node:assert/strict'
import { submitPages } from '../examples/documents/run.mjs'

const sample = { state: 'paired', pages: [{ file: 'paper.pdf', page: 1 }], language: 'English',
  required: 2, maximumTestCredits: 2, mobylah: { simulation: true, redeemable: false } }
test('a Files grant cannot switch apps or pages during submission', async () => {
  const destination = { listing: 'test.reader', version: 1 }
  const calls = []
  const phone = { call: async (name, args) => {
    calls.push([name, args])
    return { ...sample, destination, maximumTestCredits: 2.5 }
  } }
  assert.equal(await submitPages(phone, async q => q.destination.listing === destination.listing), true)
  assert.deepEqual(calls, [['document_info', undefined], ['document_submit', { extract: ['dates', 'measurements'] }]])
})
test('no submission without approval, a safe quote and a fresh grant', async () => {
  for (const change of [{ state: 'submitted' }, { maximumTestCredits: 5 }, { pages: [] },
    { mobylah: { simulation: false, redeemable: true } }]) {
    const calls = []
    await assert.rejects(submitPages({ call: async name => {
      calls.push(name)
      return { ...sample, ...change }
    } }, () => true), /test credit/)
    assert.deepEqual(calls, ['document_info'])
  }
  assert.equal(await submitPages({ call: async name => { assert.equal(name, 'document_info'); return sample } }, () => false), false)
})
test('lost response never triggers a second submission', async () => {
  let submissions = 0
  await assert.rejects(submitPages({ call: async name => {
    if (name === 'document_info') return sample
    submissions++
    throw Error('offline')
  } }, () => true), /offline/)
  assert.equal(submissions, 1)
})
