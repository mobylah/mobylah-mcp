import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog, twoProfiles } from '../examples/flow/store.mjs'
import { checkSender } from '../examples/pulse/verify.mjs'
import events from '../examples/flow/store-events.json' with { type: 'json' }

const flow = {
  id: 'mobylah.flow', name: 'Flow', plan: 'free',
  liveApp: { digest: 'f'.repeat(64), live: ['mobylahWindow'], tests: 6 }
}

test('catalog builds first-party and community links on the trusted origin', () => {
  const app = { ...flow, id: 'app.' + 'c'.repeat(32), name: 'Test\napp', url: 'https://example.org' }
  const rows = catalog({ items: [flow, app] })
  assert.equal(rows[0].link, 'https://mobylah.com/apps/flow')
  assert.equal(rows[1].link, 'https://mobylah.com/my-phone?app=' + app.id)
  assert.equal(rows[1].name, 'Test app')
  assert.equal(rows[1].url, undefined)
})

test('catalog requires a unique free Flow and skips malformed or unsupported apps', () => {
  for (const items of [[], [flow, flow], [{ ...flow, plan: 'paid' }], [{ ...flow, liveApp: {} }]]) {
    assert.throws(() => catalog({ items }))
  }
  const app = { ...flow, id: 'app.' + 'd'.repeat(32) }
  const invalid = [
    null, { ...app, plan: 'buy' }, { ...app, id: app.id + '&foo=1' },
    ...[{ tests: 0 }, { digest: 'bad' }, { live: ['unsupported'] }].map(
      change => ({ ...app, liveApp: { ...flow.liveApp, ...change } }))
  ]
  assert.equal(catalog({ items: [flow, ...invalid] }).length, 1)
})

test('two independent profiles filter opposite trades and label ETH correctly', () => {
  const [buy, sale] = twoProfiles()
  assert.equal(buy.sourceLog, events[0].id)
  assert.equal(sale.sourceLog, events[1].id)
  assert.equal(buy.headline, '753,557.24 MOBYLAH bought')
  assert.equal(buy.metrics['ETH paid'], '0.0136473')
  assert.equal(sale.headline, '2,369,377.91 MOBYLAH sold')
  assert.equal(sale.metrics['ETH at pool'], '0.04120128')
  assert.equal(sale.metrics['ETH received'], undefined)
})

test('the recorded smart account sale requires a successful matching operation', () => {
  const e = events[1]
  const tx = { from: e.sender, to: e.router, value: '0x0' }
  const op = {
    logIndex: '0x15', address: tx.to,
    topics: ['0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f',
      '0x' + 'a'.repeat(64), '0x' + e.wallet.slice(2).padStart(64, '0')],
    data: '0x' + '1'.padStart(128, '0') + '0'.repeat(128)
  }
  assert.notEqual(tx.from, e.wallet)
  checkSender(e, tx, [op])
  for (const logs of [[], [op, op], [{ ...op, topics: [op.topics[0]] }],
    [{ ...op, data: '0x' + '0'.repeat(256) }], [{ ...op, logIndex: '0x1' }]]) {
    assert.throws(() => checkSender(e, tx, logs))
  }
  assert.throws(() => checkSender({ ...e, basis: 'output' }, tx, [op]))
})
