import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deskPlan, scheduleDesk } from '../examples/desk.mjs'
import { PhoneError } from '../src/client.mjs'

function fixture(overrides = {}) {
  const seen = []
  const appId = 'mobylah.desk'
  const replies = {
    store_search: { apps: [{ appId }] },
    store_describe: { appId, version: '1.0.0', price: 'Free', actions: ['desk.draft'] },
    store_request_install: { id: 'review', status: 'pending' },
    app_result: { id: 'review', taskId: 'op', status: 'queued', appId, sent: false, visitCount: 0, draftCount: 0, next: 100000 },
  }
  const client = { call: async (name, args) => {
    seen.push([name, args])
    return { ...replies[name], ...overrides[name] }
  } }
  const run = () => scheduleDesk(client, async () => seen.push(['owner']))
  return { seen, run }
}

test('one owner-approved Desk visit, no password or inbox text', async () => {
  const { seen, run } = fixture({ app_result: { unexpected: 'private' } })
  assert.deepEqual(await run(), { status: 'queued', next: 100000 })
  assert.deepEqual(seen.map(([name]) => name), ['store_search', 'store_describe', 'store_request_install', 'owner', 'app_result'])
  assert.deepEqual(seen[2][1].desk, { workspace: 'studio', pick: 'urgent', delayMinutes: 1, repeatMinutes: 0 })
  assert.ok(Object.isFrozen(deskPlan))
})
for (const [tool, patch] of [
  ['store_search', { apps: [] }],
  ['store_describe', { actions: ['desk.draft', 'desk.send'] }],
  ['store_describe', { price: 'Paid' }],
  ['store_request_install', { status: 'completed' }],
  ['app_result', { status: 'revoked' }],
  ['app_result', { status: 'expired' }],
  ['app_result', { id: 'other' }],
  ['app_result', { sent: true }],
  ['app_result', { draftCount: 2 }],
]) {
  test('stop on ' + tool + ' ' + JSON.stringify(patch), async () => {
    const { seen, run } = fixture({ [tool]: patch })
    await assert.rejects(run, PhoneError)
    assert.equal(seen.at(-1)[0], tool)
    assert.ok(seen.filter(([name]) => name === 'store_request_install').length <= 1)
  })
}
