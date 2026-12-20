import test from 'node:test'
import assert from 'node:assert/strict'
import { verify, propose, getCopy, history, handoff, settings, listing, version } from '../examples/connected/run.mjs'
import handoffChecks from '../examples/connected/handoff-checks.json' with { type: 'json' }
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

test('watch binds a new Shortlist and verifies the owner-approved scope before disconnect', async () => {
  const [name, spec] = settings(state, '--watch')
  assert.equal(name, 'app_monitor')
  const tool = tools.find(t => t.name === name)
  assert.deepEqual(Object.keys(spec).sort(), [...tool.inputSchema.required].sort())
  assert.equal(tool.annotations.openWorldHint, true)
  assert.equal(spec.minutes, 1440)
  assert.equal(spec.notify, false)
  assert.equal(spec.saveReport, false)
  assert.throws(() => settings({ ...state, worker: {} }, '--watch'))
  assert.throws(() => verify([row], tools.filter(t => t.name !== name)))
  let changed = {}
  const phone = { async call(toolName, args) {
    if (toolName === name) {
      assert.deepEqual(args, spec)
      return { status: 'pending', id: 'request' }
    }
    assert.equal(toolName, 'app_live_status')
    assert.equal(args.id, 'request')
    return { status: 'scheduled', appId: state.appId,
      worker: { ...spec, status: 'active', nextAt: 15000, watch: { checks: 0 }, ...changed } }
  } }
  const start = () => propose(phone, state, '--watch', async () => {})
  assert.equal((await start()).watch.checks, 0)
  for (changed of [{ notify: true }, { minutes: 60 }, { saveReport: true }, { watch: undefined }, { goal: 'other topic' }])
    await assert.rejects(start(), /schedule/)
})

test('the watch example waits for a pending approval without repeating a phone change', async () => {
  const calls = []
  const phone = { async call(name, args) {
    calls.push(name)
    if (name === 'app_monitor') return { id: 'watch', status: 'pending' }
    assert.deepEqual(args, { id: 'watch' })
    if (calls.length === 2) return { status: 'pending' }
    return { appId: state.appId, status: 'scheduled',
      worker: { ...settings(state, '--watch')[1], nextAt: 32000, status: 'active', watch: { checks: 1 } } }
  } }
  await propose(phone, state, '--watch', async () => {})
  assert.deepEqual(calls, ['app_monitor', 'app_live_status', 'app_live_status'])
})

import watches from '../examples/connected/watch-checks.json' with { type: 'json' }
test('recorded watches start quietly, then save only newer story IDs during the disconnected window', () => {
  assert.equal(watches.length, 4)
  for (const { closed, observed, checks } of watches) {
    const seen = new Set()
    const [first] = checks
    assert.equal(first.action, 'baseline')
    assert.equal(first.matches.length, 0)
    assert.equal(first.considered, 0)
    let last = closed
    for (const check of checks) {
      assert.ok(check.at > last && check.at < observed)
      assert.ok(check.received <= 12 && check.considered <= Math.min(6, check.received))
      assert.ok(check.matches.length <= check.considered)
      assert.equal(check.candidates.length, check.considered)
      assert.ok(check.matches.every(m => check.candidates.includes(m.id)))
      if (check.action === 'selected') assert.equal(check.matches.length, 1)
      if (['skipped', 'no new results'].includes(check.action)) assert.equal(check.matches.length, 0)
      for (const { id, published } of check.matches) {
        assert.ok(published > first.at && published <= check.at)
        assert.ok(!seen.has(id))
        seen.add(id)
      }
      last = check.at
    }
  }
  const alert = watches.find(w => w.session === 'Push')
  assert.equal(alert.push, 'delivered')
  const filtered = watches.find(w => w.session === 'Agent')
  assert.equal(filtered.checks.length, 8)
  assert.equal(filtered.checks.filter(c => c.action === 'skipped').length, 3)
  assert.equal(filtered.checks.flatMap(c => c.candidates).length, 4)
  assert.equal(filtered.checks.flatMap(c => c.matches).length, 0)
  assert.equal(alert.checks[0].received, 12)
  assert.ok(alert.checks.some(c => c.matches.some(m => m.id === '50980826')))
})

test('Show HN scope is optional, pinned on approval, and history reads only the installed copy', async () => {
  const [name, spec] = settings(state, '--show')
  assert.deepEqual([name, spec.source, spec.query, spec.filter], ['app_monitor', 'hn', '*', 'show'])
  const schema = tools.find(t => t.name === name).inputSchema
  assert.ok(!schema.required.includes('filter'))
  assert.deepEqual(schema.properties.filter.enum, ['all', 'show', 'ask', 'stable', 'prerelease'])
  const bad = { call: async tool => tool === name ? { id: 'watch', status: 'pending' } :
    { status: 'scheduled', appId: state.appId, worker: { ...spec, status: 'active', nextAt: 100, watch: { checks: 0 }, filter: 'ask' } } }
  await assert.rejects(propose(bad, state, '--show', async () => {}), /schedule/)
  const row = { appId: state.appId, previous: [{ matches: [] }] }
  const phone = { call: async (tool, args) => {
    assert.equal(tool, 'app_history')
    assert.deepEqual(args, { id: state.appId })
    return row
  } }
  assert.deepEqual(await history(phone, state), row.previous)
  row.previous = Array(9).fill({ matches: [] })
  await assert.rejects(history(phone, state), /history/)
  row.previous = [{ matches: Array(13).fill({}) }]
  await assert.rejects(history(phone, state), /history/)
  row.appId = 'local.' + 'b'.repeat(32)
  row.previous = []
  await assert.rejects(history(phone, state), /history/)
})

test('handoff reads only one selected read-only copy and never falls back to a write', async () => {
  const copy = { ...state, listing, listingVersion: version, service: true, readOnly: true }
  const calls = []
  let apps = []
  const phone = { async call(name, args) {
    calls.push(name)
    if (name === 'apps_list') return { apps }
    assert.deepEqual(args, { id: state.appId })
    if (name === 'app_live_status') return { ...state, worker: { query: '*', filter: 'show', watch: { checks: 1, matches: [] } } }
    if (name === 'app_history') return { appId: state.appId, previous: [{ query: 'playwright', matches: [] }] }
    assert.fail('Unexpected tool')
  } }
  for (apps of [[], [copy, copy], [{ ...copy, tool: {} }], [{ ...copy, readOnly: false }],
    [{ ...copy, listingVersion: 'changed' }], [{ ...copy, appId: 'not a copy' }]]) {
    await assert.rejects(handoff(phone), /read only/)
    assert.deepEqual(calls.splice(0), ['apps_list'])
  }
  apps = [copy, { service: false }]
  const result = await handoff(phone)
  assert.equal(result.activeSearch.filter, 'show')
  assert.equal(result.previous[0].query, 'playwright')
  assert.deepEqual(calls, ['apps_list', 'app_live_status', 'app_history'])
})

test('hosted handoffs saved packages while disconnected and kept them through a quiet watch baseline', () => {
  assert.deepEqual(handoffChecks.map(c => c.platform), ['Chrome desktop', 'WebKit mobile viewport'])
  for (const c of handoffChecks) {
    assert.ok(Date.parse(c.firstClosed) < Date.parse(c.saved))
    assert.ok(Date.parse(c.saved) < Date.parse(c.reopened))
    assert.ok(Date.parse(c.reopened) < Date.parse(c.secondSearch.baseline))
    assert.equal(c.packages.length, 6)
    assert.equal(new Set(c.packages.map(p => p.name)).size, 6)
    assert.ok(c.packages.every(p => p.version))
    assert.equal(c.secondSearch.filter, 'show')
    assert.equal(c.secondSearch.received, 12)
    assert.deepEqual(c.readOnly, { visible: ['Shortlist'], previousMatches: 6, runs: 1 })
  }
})
