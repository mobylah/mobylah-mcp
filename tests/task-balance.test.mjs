import test from 'node:test'
import assert from 'node:assert/strict'
import { offline, reviewReport } from '../examples/task-balance/run.mjs'

function fixture(overrides = {}, result = {}) {
  const calls = []
  const appId = 'local.' + 'f'.repeat(32)
  const listing = 'mobylah.upgraderadar'
  const quote = '1'.repeat(32)
  const phone = { async call(tool, args) {
    calls.push(tool)
    if (tool === 'apps_list') return { apps: [{ appId, listing, service: true, installed: true }] }
    if (tool === 'paid_quote') {
      assert.deepEqual(args, { appId, query: 'microsoft/playwright' })
      return { listing, quote, query: args.query, source: 'github', amount: 500, unit: 'MOBYLAH',
        until: Date.now() + 120000, ...overrides }
    }
    assert.equal(tool, 'paid_schedule')
    assert.deepEqual(args, { quote, amount: 500, everyMinutes: 1440 })
    return { plan: 'a'.repeat(32), state: 'pending', amount: 500, unit: 'MOBYLAH',
      charged: 0, everyMinutes: 1440, ...result }
  } }
  return { phone, calls }
}

test('quote only unless the caller explicitly requests review', async () => {
  const { phone, calls } = fixture()
  assert.equal((await reviewReport(phone)).charged, 0)
  assert.deepEqual(calls, ['apps_list', 'paid_quote'])
})
test('a daily proposal is pending and never executes the quote', async () => {
  const { phone, calls } = fixture()
  const response = await reviewReport(phone, () => true)
  assert.deepEqual(response, await offline())
  assert.equal(response.state, 'pending owner approval')
  assert.deepEqual(calls, ['apps_list', 'paid_quote', 'paid_schedule'])
})
test('reject changed terms, stale quotes and unexpected approvals', async () => {
  for (const patch of [{ amount: 501 }, { quote: 'bad' }, { listing: 'other' }, { unit: 'ETH' },
    { until: 0 }, { source: 'other' }, { query: 'other/repo' }]) {
    const { phone, calls } = fixture(patch)
    await assert.rejects(reviewReport(phone, () => true))
    assert.deepEqual(calls, ['apps_list', 'paid_quote'])
  }
  for (const patch of [{ charged: 500 }, { state: 'active' }, { everyMinutes: 60 }])
    await assert.rejects(reviewReport(fixture({}, patch).phone, () => true))
})
