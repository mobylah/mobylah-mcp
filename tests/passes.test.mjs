import test from 'node:test'
import assert from 'node:assert/strict'
import { previewPass, draft } from '../examples/passes.mjs'

function fixture(status = 'completed', overrides = {}) {
  const calls = []
  const app = { appId: 'mobylah.passes', version: '1.0.0', price: 'Free', actions: ['campaign.preview'] }
  const result = { status, draftId: 'sample', draft, visibility: 'private', published: false, network: 'Robinhood Chain' }
  let decided = false
  const client = { async call(name, args) {
    calls.push({ name, args })
    switch (name) {
      case 'store_search': return { apps: [app] }
      case 'store_describe': return { ...app, ...overrides }
      case 'store_request_install': return { id: 'review', status: 'pending' }
      case 'app_result':
        assert.equal(decided, true)
        assert.deepEqual(args, { id: 'review' })
        return result
      case 'app_run': return { ...result, preview: 'Private preview' }
      default: assert.fail('Unexpected call')
    }
  } }
  return { calls, run: () => previewPass(client, () => { decided = true }) }
}

test('an approved request creates one draft and previews the same draft', async () => {
  const { run, calls } = fixture()
  assert.equal((await run()).published, false)
  assert.deepEqual(calls.map(c => c.name), ['store_search', 'store_describe', 'store_request_install', 'app_result', 'app_run'])
  const install = calls[2].args
  const preview = calls[4].args
  assert.deepEqual(install.draft, { title: 'Deep Blue', seats: 32, minimum: '750' })
  assert.equal(preview.action, 'campaign.preview')
  assert.equal(preview.draftId, 'sample')
  assert.notEqual(install.requestKey, preview.requestKey)
})

for (const state of ['pending', 'denied', 'expired', 'revoked', 'removed']) {
  test('no further app action after ' + state, async () => {
    const { run, calls } = fixture(state)
    await assert.rejects(run(), new RegExp(state))
    assert.equal(calls.at(-1).name, 'app_result')
  })
}

test('unexpected price or version stops before a grant request', async () => {
  for (const override of [{ price: 'Paid' }, { version: '2.0.0' }]) {
    const { run, calls } = fixture('completed', override)
    await assert.rejects(run(), /manifest/)
    assert.equal(calls.length, 2)
  }
})
