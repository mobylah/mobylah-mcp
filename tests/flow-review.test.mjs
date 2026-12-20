import test from 'node:test'
import assert from 'node:assert/strict'
import { example, explain, review } from '../examples/flow/review.mjs'

test('Replay the two confirmed buys and only suggest a target when requested', () => {
  const sample = example()
  assert.equal(explain(sample).minimum, '')
  assert.match(explain(sample).answer, /738,680.31 to 787,793.69/)
  assert.equal(explain(sample, true).minimum, '800000000000000000000000')
  assert.equal(explain({ ...sample, canSuggest: false }, true).minimum, '')
  sample.event.trades[0].amount = '1'
  assert.throws(() => explain(sample), /Inconsistent/)
})
test('One claim produces one scoped reply and no watch mutation', async () => {
  const task = { ...example(), requestId: 'sample', appId: 'example' }
  const calls = []
  const phone = { async call(name, data) {
    calls.push(name)
    if (name === 'app_review_next') return task
    assert.deepEqual(data, { ...explain(task), appId: task.appId, requestId: task.requestId })
    return { status: 'delivered' }
  } }
  assert.equal((await review(phone)).status, 'delivered')
  assert.deepEqual(calls, ['app_review_next', 'app_review_reply'])
  assert.equal((await review({ call: async () => ({ status: 'empty' }) })).status, 'empty')
})
