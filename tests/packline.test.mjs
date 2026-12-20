import test from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import tools from '../docs/tools.json' with { type: 'json' }
import { app, create, checks, code, digest, version } from '../examples/live-apps/packline.mjs'
import { verify, listing, install, sample, run } from '../examples/live-apps/run.mjs'

// Only the committed example is executed here. Never evaluate downloaded app code.
const execute = Function('input', '"use strict";\n' + code)
const batch = (batch, saved = {}) => execute({ batch, liveState: JSON.stringify(saved) })
const spec = { digest: version, tests: 7, live: ['liveState'] }
const store = { id: listing, name: 'Packline', plan: 'free', liveApp: spec }
const suffix = 'b'.repeat(32)
const item = {
  appId: 'local.' + suffix, tool: { name: 'app_local_' + suffix }, version: 'local-copy',
  service: true, listing, listingVersion: version, run: 0,
}

test('public Store listing matches this source and the MCP tools', () => {
  assert.equal(version, '085d026fb6acba91873f3b87b5f404bf07803555f8561694daf9027661a528ee')
  verify([store], tools)
  for (const row of [{ ...store, plan: 'once' }, { ...store, id: 'other' },
    { ...store, liveApp: { ...spec, digest: 'other' } }, { ...store, liveApp: undefined }])
    assert.throws(() => verify([row], tools))
  assert.throws(() => verify([store], tools.filter(t => t.name !== 'app_publish')))
})

test('the five author cases and two additional checks match the committed function', () => {
  assert.equal(app.tests.length + checks.length, 7)
  for (const { label, inputs, expect } of [...app.tests, ...checks]) {
    const actual = execute(inputs)
    for (const [key, value] of Object.entries(expect)) assert.deepEqual(actual[key], value, label)
  }
})

test('duplicates, conflicts, shortages and retries cross separate invocations', () => {
  const first = batch(sample)
  assert.equal(first.headline, '8 units to pack')
  assert.deepEqual(first.metrics, { available: 4, received: 12, blocked: 1, duplicates: 1 })
  const second = batch('order-1,tee,-8\nORDER-1,TEE,-9\nORDER-2,TEE,-7\nIN2,TEE,4\nORDER-2,TEE,-7', first.nextState)
  assert.deepEqual(second.rows.map(r => r.action), ['Duplicate', 'ID conflict', 'Short', 'Received', 'Pack'])
  assert.equal(second.rows[2].missing, 3)
  const totals = batch('STOCK', second.nextState)
  assert.deepEqual(totals.rows, [{ sku: 'TEE', available: 1 }])
  assert.deepEqual(totals.nextState, second.nextState)
  assert.equal(batch('STOCK').metrics.products, 0)
})

test('replay the three sample CSVs and recover the same five end balances', () => {
  let state = {}
  const expected = [
    [15, 2378, 1110, 2, 1, 1268],
    [14, 574, 1244, 2, 3, 598],
    [14, 625, 706, 2, 4, 517],
  ]
  for (const [i, row] of expected.entries()) {
    const path = new URL('../examples/live-apps/sample/batch-' + (i + 1) + '.csv', import.meta.url)
    const result = batch(readFileSync(path, 'utf8'), state)
    const { received, blocked, duplicates, available } = result.metrics
    const packed = result.rows.reduce((sum, line) => line.action === 'Pack' ? sum - line.delta : sum, 0)
    assert.deepEqual([result.rows.length, received, packed, blocked, duplicates, available], row)
    state = JSON.parse(JSON.stringify(result.nextState))
  }
  assert.equal(state.seen.length, 29)
  assert.deepEqual(batch('STOCK', state).rows.map(r => [r.sku, r.available]),
    [['BOX-L', 37], ['LABEL', 246], ['PAD-5', 161], ['POUCH', 71], ['TAPE', 2]])
})

test('a malformed batch never updates the saved object', () => {
  const saved = batch(sample).nextState
  for (const rows of ['A,TEE,5\nB,TEE,0', 'A,TEE,-0.4', 'ref,sku,delta', 'B,TEE,2,1', 'A,S,1\n'.repeat(31)])
    assert.throws(() => batch(rows, saved))
  assert.equal(batch('STOCK', saved).metrics.available, 4)
})

test('creator never installs a changed draft or failed test suite', async () => {
  for (const fail of ['draft', 'test', '']) {
    const called = []
    let revision
    const phone = { async call(name, args) {
      called.push(name)
      if (name === 'app_scout') return { scan: 'scan' }
      if (name === 'app_make') {
        revision = digest(args.app)
        return { draft: 'draft', version: fail === 'draft' ? 'other' : revision }
      }
      if (name === 'app_test') return { passed: true, tests: Array.from({ length: 7 }, () => ({ ok: fail !== 'test' })) }
      assert.equal(name, 'app_install')
      return { name: 'Packline Lab', service: true, version: revision }
    } }
    if (fail) await assert.rejects(create(phone))
    else await create(phone)
    assert.equal(called.includes('app_install'), !fail)
  }
})

test('recipient must review a fresh install, can reuse it and cannot overwrite an existing ledger with samples', async () => {
  for (const mode of ['new', 'denied', 'version changed', 'installed']) {
    let reviewed = false
    const phone = { async call(name, args) {
      switch (name) {
        case 'store_search': return { listings: [{ appId: listing, service: true }] }
        case 'store_describe': return { appId: listing, price: 'Free', version: mode === 'version changed' ? 'changed' : version,
          service: true, installed: mode === 'installed' }
        case 'app_install_live':
          assert.deepEqual(args, { appId: listing, version })
          return { id: 'req', status: 'pending' }
        case 'app_live_status':
          if (args.id === 'req') {
            assert.equal(reviewed, true)
            return { ...item, status: mode === 'denied' ? 'denied' : 'installed' }
          }
          return { ...item, run: mode === 'installed' ? 7 : 0 }
        case 'apps_list': return { apps: [{ ...item, listing: 'unrelated' }, item] }
        case 'app_use': {
          const existing = mode === 'installed'
          assert.deepEqual(args.inputs, { expectedRun: existing ? 7 : 0, saveReport: true, batch: existing ? 'STOCK' : sample })
          return { ...item, run: existing ? 8 : 1, execution: 'mobylah_server', report: { savedTo: 'Files' } }
        }
        default: assert.fail(name)
      }
    } }
    const task = install(phone, () => { reviewed = true })
    if (mode === 'denied' || mode === 'version changed') await assert.rejects(task)
    else await run(phone, await task)
    assert.equal(reviewed, mode === 'new' || mode === 'denied')
  }
})
