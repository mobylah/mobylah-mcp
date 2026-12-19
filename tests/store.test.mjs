import {test} from 'node:test'
import assert from 'node:assert/strict'
import {beaconId, proposeBeacon, readBeacon} from '../examples/store.mjs'
import tools from '../docs/tools.json' with { type: 'json' }

const start = '2030-02-01T12:15:00.000Z'
const version = 'f'.repeat(64)
const taskId = 'c'.repeat(32)

function fixture(overrides = {}) {
  const app = { appId: beaconId, installed: true, version, actions: ['project.task'],
    access: 'ask_per_schedule', plan: 'free' }
  const calls = []
  return { calls, async call(tool, args) {
    calls.push({ tool, args })
    switch (tool) {
      case 'store_search': return { listings: [{ name: 'Beacon', appId: 'app.' + 'c'.repeat(32) },
        { ...app, publisher: 'Mobylah', project: true, ...overrides.listing }] }
      case 'apps_list': return { apps: [{ ...app, ...overrides.app }] }
      case 'store_describe': return { ...app, examples: ['Do something else'], ...overrides.meta }
      case 'app_run': return { id: 'fixture', status: 'pending' }
      case 'app_result': return { taskId, appId: beaconId, status: 'completed', ...overrides.result }
      default: assert.fail('Unexpected call')
    }
  } }
}

test('propose exactly one review for the installed Beacon edition', async () => {
  const phone = fixture()
  const offer = await proposeBeacon(phone, start)
  assert.equal(offer.status, 'pending')
  assert.deepEqual(phone.calls.map(c => c.tool), ['store_search', 'apps_list', 'store_describe', 'app_run'])
  const req = phone.calls.at(-1).args
  const schema = tools.find(t => t.name === 'app_run').inputSchema
  assert.ok(schema.properties.action.enum.includes(req.action))
  assert.equal(req.action, 'project.task')
  assert.equal(req.appId, beaconId)
  assert.equal(req.version, version)
  assert.equal(req.task.startAt, start)
  assert.deepEqual(req.task.steps.map(s => s.target), ['One digit off', 'Different contract', 'Original', 'Exact'])
  assert.equal(req.task.steps[2].whenVisible, 'Different contract')
  assert.equal(req.task.runs, undefined)
  assert.ok(schema.required.every(k => Object.hasOwn(req, k)))
})

test('no automatic substitution, purchase or retry on an unexpected edition', async () => {
  for (const change of [{ listing: { installed: false } }, { listing: { publisher: 'Community' } },
    { app: { plan: 'once' } }, { meta: { version: 'b'.repeat(64) } }, { app: { appId: 'other' } }]) {
    const phone = fixture(change)
    await assert.rejects(proposeBeacon(phone, start))
    assert.ok(!phone.calls.some(c => c.tool === 'app_run'))
  }
})

test('reading a result never proposes another task', async () => {
  const phone = fixture()
  await assert.rejects(readBeacon(phone, 'bad-id'))
  assert.equal((await readBeacon(phone, taskId)).status, 'completed')
  assert.deepEqual(phone.calls, [{ tool: 'app_result', args: { id: taskId } }])
  await assert.rejects(readBeacon(fixture({ result: { appId: 'someone-else' } }), taskId))
})

test('Store request schemas separate built-in approvals from Swift project tasks', () => {
  const request = tools.find(t => t.name === 'store_request_install').inputSchema
  const task = tools.find(t => t.name === 'app_run').inputSchema
  assert.deepEqual(request.properties.appId.enum.slice().sort(), ['mobylah.browser', 'mobylah.desk', 'mobylah.repo'])
  assert.deepEqual(task.properties.action.enum, ['project.task'])
  assert.ok(task.required.includes('task'))
  assert.equal(request.additionalProperties, false)
  assert.equal(task.additionalProperties, false)
})
