import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { verify } from '../examples/ios/Fairshare/verify.mjs'

const trace = () => JSON.parse(readFileSync(new URL('../examples/ios/Fairshare/run/timeline.json', import.meta.url)))

test('both recorded choices reconcile with the pool', () => {
  assert.deepEqual(verify(), [
    { members: 5, perMember: 3146422, remainder: 1 },
    { members: 3, perMember: 5244037, remainder: 0 }
  ])
})

test('reject a one-token error even if the job still reports success', () => {
  const events = trace()
  let changed = 0
  for (const observation of events.filter(e => e.event === 'observation')) {
    observation.labels = observation.labels.map(label => {
      if (label !== 'Leftover Tokens: 1') return label
      changed++
      return 'Leftover Tokens: 2'
    })
  }
  assert.equal(changed, 2)
  assert.throws(() => verify({ events }), /Incorrect visible result/)
})

test('reject missing client disconnects and mismatched screenshots', () => {
  const events = trace()
  assert.throws(() => verify({ events: events.filter(e => e.event !== 'client_closed') }))
  events.find(e => e.event === 'screenshot').sha256 = '0'.repeat(64)
  assert.throws(() => verify({ events }))
  assert.throws(() => verify({ projectZip: Buffer.from('invalid') }), /Wrong project archive/)
})
