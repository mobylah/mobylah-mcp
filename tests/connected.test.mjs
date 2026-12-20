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

import records from '../examples/connected/worker-checks.json' with { type: 'json' }
test('worker example requests two decisions and requires a matching goal', async () => {
  const [name, spec] = settings(state, '--worker')
  assert.equal(name, 'app_worker')
  const schema = tools.find(t => t.name === name).inputSchema
  assert.deepEqual(Object.keys(spec).sort(), [...schema.required].sort())
  assert.equal(spec.goal, records[0].goal)
  assert.equal(spec.runs, 2)
  assert.throws(() => verify([row], tools.filter(t => t.name !== 'app_worker')))
  const client = { async call(t) {
    if (t === name) return { id: 'request', status: 'pending' }
    return { status: 'scheduled', appId: state.appId, worker: { ...spec, nextAt: 20000, status: 'active', goal: 'other goal' } }
  } }
  await assert.rejects(propose(client, state, '--worker', async () => {}), /Check the schedule/)
})
test('recorded checks occurred after disconnect, honored the choice set and did not repeat saved IDs', () => {
  for (const search of records) {
    const seen = new Set()
    let prior = search.closed
    for (const c of search.checks) {
      assert.ok(prior < c.fetched && c.fetched <= c.decided && c.decided <= c.finished && c.finished < search.opened)
      assert.ok(c.candidates.every(id => !seen.has(id)))
      if (c.action === 'selected') {
        assert.ok(c.candidates.includes(c.selection))
        assert.ok(c.decided <= c.inspected && c.inspected <= c.finished && c.csv)
        seen.add(c.selection)
      } else {
        assert.equal(c.action, 'skipped')
        assert.ok(!c.selection && !c.csv && !c.inspected)
      }
      prior = c.finished
    }
  }
  const [browser, report, unrelated] = records.map(s => s.checks[0])
  assert.deepEqual(browser.candidates, report.candidates)
  assert.deepEqual(browser.candidates, unrelated.candidates)
  assert.notEqual(browser.selection, report.selection)
  assert.equal(unrelated.action, 'skipped')
})
