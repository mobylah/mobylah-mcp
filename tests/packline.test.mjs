import test from 'node:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import tools from '../docs/tools.json' with { type: 'json' }
import { app, create, checks, code, digest, version } from '../examples/live-apps/packline.mjs'
import { verify, listing, install, sample, run, schedule, trigger } from '../examples/live-apps/run.mjs'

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

test('schedule requires an unused matching installation and an approved four-run plan', async () => {
  const schema = tools.find(t => t.name === 'app_schedule').inputSchema
  for (const mode of ['ok', 'started', 'queued', 'different', 'pending', 'denied', 'wrong copy']) {
    const calls = []
    let reviewed = false
    const phone = { async call(name, args) {
      calls.push(name)
      if (name === 'app_live_status' && args.id === item.appId) {
        return { ...item, version: mode === 'different' ? 'changed' : item.version, run: mode === 'started' ? 1 : 0,
          queue: mode === 'queued' ? { status: 'active' } : undefined }
      }
      if (name === 'app_schedule') {
        assert.deepEqual(Object.keys(args).sort(), [...schema.required].sort())
        assert.equal(args.expectedRun, 0)
        assert.equal(args.saveReport, true)
        assert.equal(args.appId, item.appId)
        assert.equal(args.batches.length, 4)
        assert.equal(args.batches[3].batch, 'STOCK')
        assert.deepEqual(args.batches.slice(0, 3).map(b => b.batch.trim().split('\n').length - 1), [15, 14, 14])
        for (const b of args.batches) assert.deepEqual(Object.keys(b), ['batch'])
        return { id: 'review', status: 'pending' }
      }
      assert.equal(name, 'app_live_status')
      assert.equal(args.id, 'review')
      assert.equal(reviewed, true)
      return { status: ['denied', 'pending'].includes(mode) ? mode : 'scheduled',
        appId: mode === 'wrong copy' ? 'other' : item.appId, queue: { total: 4 } }
    } }
    const go = () => schedule(phone, item, async () => { reviewed = true })
    if (mode === 'ok') assert.equal((await go()).total, 4)
    else await assert.rejects(go())
    assert.equal(calls.includes('app_schedule'), !['started', 'queued', 'different'].includes(mode))
    assert.equal(calls.includes('app_use'), false)
  }
  await assert.rejects(schedule({}, { ...item, run: 1 }), /empty/)
  await assert.rejects(schedule({}, { ...item, listingVersion: 'new' }), /empty/)
})

test('reproduce the four hosted CSV checksums from the published sample inputs', () => {
  const read = file => readFileSync(new URL('../examples/live-apps/sample/' + file, import.meta.url), 'utf8')
  const receipt = JSON.parse(read('scheduled-run.json'))
  let state = {}
  assert.equal(receipt.runs.length, 4)
  for (const [index, run] of receipt.runs.entries()) {
    assert.equal(run.run, index + 1)
    assert.ok(run.at > receipt.disconnected && run.at < receipt.readAfterReopening)
    if (index) assert.ok(Date.parse(run.at) - Date.parse(receipt.runs[index - 1].at) >= 10000)
    const out = batch(index === 3 ? 'STOCK' : read('batch-' + (index + 1) + '.csv'), state)
    state = out.nextState
    assert.equal(out.metrics.available, run.available)
    const keys = index === 3 ? ['sku', 'available'] : ['ref', 'sku', 'delta', 'action', 'missing', 'available']
    const rows = [keys, ...out.rows.map(row => keys.map(k => row[k]))]
    const csv = rows.map(row => row.map(x => '"' + String(x).replaceAll('"', '""') + '"').join(',') + '\r\n').join('')
    assert.equal(createHash('sha256').update(csv).digest('hex'), run.sha256)
  }
  assert.deepEqual(Object.fromEntries(state.stock), receipt.stock)
})

test('file trigger sends only a rule, waits for the owner and checks the exact app and filter', async () => {
  const schema = tools.find(t => t.name === 'app_trigger').inputSchema
  assert.equal(schema.additionalProperties, false)
  assert.deepEqual(schema.properties.fileType.enum, ['csv', 'txt', 'json'])
  assert.equal(schema.properties.hours.maximum, 168)
  assert.throws(() => verify([store], tools.filter(t => t.name !== 'app_trigger')))
  for (const mode of ['ok', 'changed', 'busy', 'existing', 'denied', 'wrong filter', 'other installation', 'no report']) {
    const calls = []
    let reviewed = false
    const phone = { async call(name, args) {
      calls.push(name)
      if (name === 'app_trigger') {
        assert.deepEqual(Object.keys(args).sort(), [...schema.required].sort())
        assert.deepEqual(args, { appId: item.appId, expectedRun: 0, field: 'batch', fileType: 'csv',
          prefix: 'orders-', hours: 1, constants: {}, saveReport: true })
        return { id: 'request', status: 'pending' }
      }
      assert.equal(name, 'app_live_status')
      if (args.id === item.appId) return {
        ...item, run: mode === 'changed' ? 1 : 0, queue: mode === 'busy' ? { status: 'active' } : null,
        trigger: mode === 'existing' ? { status: 'active' } : null,
      }
      assert.equal(args.id, 'request')
      assert.ok(reviewed)
      return { status: mode === 'denied' ? 'denied' : 'enabled', appId: item.appId, trigger: {
        appId: mode === 'other installation' ? 'other' : item.appId, status: 'active',
        field: 'batch', prefix: mode === 'wrong filter' ? '' : 'orders-', fileType: 'csv',
        saveReport: mode !== 'no report', until: Date.now() + 3600000,
      } }
    } }
    const start = () => trigger(phone, item, async () => { reviewed = true })
    if (mode === 'ok') assert.equal((await start()).prefix, 'orders-')
    else await assert.rejects(start())
    assert.deepEqual(calls, ['changed', 'busy', 'existing'].includes(mode) ? ['app_live_status']
      : ['app_live_status', 'app_trigger', 'app_live_status'])
  }
  await assert.rejects(trigger({}, { ...item, run: 2 }), /empty/)
  await assert.rejects(trigger({}, { ...item, listingVersion: 'other' }), /empty/)
})

test('merchandise upload keeps duplicates, conflicts and shortages out of stock changes', () => {
  const text = readFileSync(new URL('../examples/live-apps/sample/orders-tour.csv', import.meta.url), 'utf8')
  const result = batch(text)
  assert.equal(result.headline, '454 units to pack')
  assert.deepEqual(result.metrics, { received: 635, available: 181, duplicates: 1, blocked: 3 })
  assert.equal(result.rows.length, 14)
  assert.deepEqual(result.rows.filter(r => r.missing).map(r => [r.sku, r.missing]), [['VINYL', 7], ['HOODIE-M', 7]])
  assert.equal(result.rows.at(-1).action, 'ID conflict')
  assert.deepEqual(Object.fromEntries(result.nextState.stock), { 'HOODIE-M': 48, 'TEE-L': 94, VINYL: 37, POSTER: 2 })
})

test('recompute the production report and check both disconnected intervals', () => {
  const read = file => readFileSync(new URL('../examples/live-apps/sample/' + file, import.meta.url), 'utf8')
  const record = JSON.parse(read('upload-run.json'))
  const a = record.profileWithAgent
  assert.ok(a.disconnected < a.queued && a.queued < a.browserClosed)
  assert.equal(a.runsAfterDuplicate, 1)
  for (const check of [a, record.profileWithoutAgent]) {
    assert.ok(Date.parse(check.browserClosed) < Date.parse(check.reportSaved))
    assert.ok(Date.parse(check.reportSaved) < Date.parse(check.checkedAgain))
  }
  assert.equal(record.input, 'orders-tour.csv')
  const result = batch(read('orders-tour.csv'))
  assert.equal(result.rows.length, record.rows)
  assert.deepEqual(result.metrics, record.metrics)
  const keys = ['ref', 'sku', 'delta', 'action', 'missing', 'available']
  const rows = [keys, ...result.rows.map(r => keys.map(k => r[k]))]
  const csv = rows.map(row => row.map(x => '"' + String(x).replaceAll('"', '""') + '"').join(',') + '\r\n').join('')
  assert.equal(createHash('sha256').update(csv).digest('hex'), record.sha256)
})
