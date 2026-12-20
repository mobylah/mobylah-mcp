import test from 'node:test'
import assert from 'node:assert/strict'
import { verify, propose, getCopy, settings, listing, version } from '../examples/connected/run.mjs'
import tools from '../docs/tools.json' with { type: 'json' }

const row = { name: 'Shortlist', id: listing, plan: 'free', liveApp: { digest: version, live: ['liveState'] } }
const state = { appId: 'local.' + 'a'.repeat(32), run: 0, version: 'installed' }
test('connected example pins the edition and requires a free service and the API tool', () => {
  verify([row], tools)
  assert.throws(() => verify([{ ...row, plan: 'once' }], tools))
  assert.throws(() => verify([{ ...row, liveApp: { digest: 'old' } }], tools))
  assert.throws(() => verify([row], tools.filter(t => t.name !== 'app_connect')))
})
test('read-only status never installs a missing app', async () => {
  const calls = []
  await assert.rejects(getCopy({ call: async name => { calls.push(name); return { apps: [] } } }), /No installed/)
  assert.deepEqual(calls, ['apps_list'])
})
test('the example cannot replace a previous request or write an arbitrary source', () => {
  for (const key of ['queue', 'worker', 'trigger', 'run']) assert.throws(() => settings({ ...state, [key]: 1 }, '--connect'))
  assert.throws(() => settings(state, 'other'))
  const [tool, data] = settings(state, '--connect')
  const schema = tools.find(t => t.name === tool).inputSchema
  assert.deepEqual(schema.required.slice().sort(), Object.keys(data).sort())
  assert.deepEqual(schema.properties.source.enum, ['npm', 'hn'])
  assert.equal(schema.additionalProperties, false)
  assert.equal(data.runs, 1)
})
test('connection needs the exact grant after phone review', async () => {
  let approved = false, changed = false
  const [tool, data] = settings(state, '--connect')
  const phone = { async call(name, input) {
    if (name === tool) {
      assert.deepEqual(input, data)
      return { id: 'request', status: 'pending' }
    }
    assert.equal(name, 'app_live_status')
    assert.deepEqual(input, { id: 'request' })
    if (!approved) return { status: 'denied' }
    return { appId: state.appId, status: 'scheduled',
      worker: { ...data, status: 'active', nextAt: 15000, source: changed ? 'npm' : data.source } }
  } }
  await assert.rejects(propose(phone, state, '--connect', async () => {}), /not confirmed/)
  const worker = await propose(phone, state, '--connect', async () => { approved = true })
  assert.equal(worker.status, 'active')
  changed = true
  await assert.rejects(propose(phone, state, '--connect', async () => {}), /Check the schedule/)
})
