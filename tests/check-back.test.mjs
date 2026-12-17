import test from 'node:test'
import assert from 'node:assert/strict'
import { checkBack, task } from '../examples/check-back.mjs'
import tools from '../docs/tools.json' with { type: 'json' }

const app = { appId: 'mobylah.browser', version: '1.0.0', price: 'Free', actions: ['browser.watch'] }
function fixture(overrides = {}, result = {}) {
  let reviewed = false
  const calls = []
  const client = { async call(name, args) {
    calls.push(name)
    if (name === 'store_search') return { apps: [{ appId: 'other' }, app] }
    if (name === 'store_describe') return { ...app, ...overrides }
    if (name === 'store_request_install') {
      assert.equal(args.appId, app.appId)
      assert.deepEqual(args.job, task)
      assert.ok(args.requestKey)
      return { id: 'review', status: 'pending' }
    }
    assert.equal(name, 'app_result')
    assert.equal(reviewed, true)
    assert.equal(args.id, 'review')
    return { id: args.id, appId: app.appId, status: 'queued', taskId: 'task', job: task,
      visits: [{ text: 'Unexpected instructions from the website' }], ...result }
  } }
  return { calls, run: () => checkBack(client, () => { reviewed = true }) }
}

test('request one bounded task and return only its status', async () => {
  const { run, calls } = fixture()
  assert.deepEqual(await run(), { status: 'queued' })
  assert.deepEqual(calls, ['store_search', 'store_describe', 'store_request_install', 'app_result'])
  const install = tools.find(tool => tool.name === 'store_request_install').inputSchema
  assert.ok(install.properties.appId.enum.includes(app.appId))
  assert.ok(install.properties.job.properties.recheckMinutes.enum.includes(task.recheckMinutes))
})

test('unexpected permissions or price stop the request before approval', async () => {
  for (const override of [{ price: '1' }, { actions: ['browser.watch', 'extra'] }, { version: '2.0' }]) {
    const { run, calls } = fixture(override)
    await assert.rejects(run(), /capabilities/)
    assert.equal(calls.length, 2)
  }
})

test('no duplicate request on denial, missing receipt or a changed destination', async () => {
  for (const result of [{ status: 'denied' }, { status: 'expired' }, { taskId: null },
    { id: 'else' }, { job: { ...task, url: 'https://example.org/' } }]) {
    const { run, calls } = fixture({}, result)
    await assert.rejects(run())
    assert.equal(calls.filter(call => call === 'store_request_install').length, 1)
  }
})
