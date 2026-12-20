import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import tools from '../docs/tools.json' with { type: 'json' }
import { report, pulseApp, quantity } from '../examples/pulse/app.mjs'
import { propose, contract, replay, waitForStart } from '../examples/pulse/run.mjs'

for (const { label, inputs, expect } of pulseApp().tests) {
  test('Pulse · ' + label, () => {
    const actual = report(inputs)
    for (const [key, value] of Object.entries(expect)) assert.deepEqual(actual[key], value)
  })
}

test('Pulse · recorded movements, wallet amounts and pool amounts remain distinct', () => {
  const [transfer, sale, buy, pool] = replay()
  assert.deepEqual(transfer.metrics, { From: '0xd3a1…c111', To: '0x3d1e…e697' })
  assert.equal(transfer.headline, 'Sent 10,000,000 MOBYLAH')
  assert.equal(sale.headline, 'Sold 681,158.88 MOBYLAH')
  assert.deepEqual(sale.metrics, { Seller: '0xfd57…08fe', 'ETH received': '0.01281739' })
  assert.equal(buy.headline, 'Bought 49,113.38 MOBYLAH')
  assert.deepEqual(buy.metrics, { Buyer: '0x2eb2…c9f2', 'ETH paid': '0.001' })
  assert.equal(pool.headline, 'Sold 40,864.88 MOBYLAH')
  assert.deepEqual(pool.metrics, { Seller: '0x49e2…95ac', 'ETH at pool': '0.00077987' })
  assert.equal(quantity('000000000000000001', 8), '<0.00000001')
  assert.equal(quantity('999999999999999999999999999999999999999', 2), '1,000,000,000,000,000,000,000')
})

function fixture(fail = false) {
  const calls = []
  const appId = 'local.' + '1'.repeat(32)
  let target
  return {
    calls, appId,
    async call(name, args) {
      calls.push(name)
      const { inputSchema } = tools.find(t => t.name === name)
      assert.deepEqual(Object.keys(args).sort(), [...inputSchema.required].sort())
      if (name === 'app_scout') return { scan: 's', privateApps: target ? [target] : [] }
      if (name === 'app_make') {
        assert.equal(args.app.tests.length, 4)
        const version = createHash('sha256').update(JSON.stringify(args.app)).digest('hex')
        target = { appId, name: args.app.name, version, private: true }
        return { draft: 'd', version }
      }
      if (name === 'app_test') {
        assert.equal(args.checks.length, 2)
        return { passed: true, tests: Array.from({ length: 6 }, (_, i) => ({ ok: !fail || i !== 5 })) }
      }
      if (name === 'app_install') return target
      if (name === 'app_watch') {
        assert.deepEqual(args, { appId, contract, wallet: '', hours: 1, mode: 'match', inputs: { minimum: '0' } })
        return { status: 'pending', until: Date.now() + 120_000 }
      }
      assert.equal(name, 'app_watch_status')
      return { status: 'active', startBlock: 142538038 }
    }
  }
}

test('Pulse · approval is separate, and an active watch is reused', async () => {
  const phone = fixture()
  const { appId, request } = await propose(phone)
  assert.equal(request.status, 'pending')
  assert.deepEqual(phone.calls, ['app_scout', 'app_make', 'app_test', 'app_install', 'app_watch'])
  const status = await waitForStart(phone, appId, request.until)
  assert.equal(status.startBlock, 142538038)
  assert.equal((await propose(phone)).reused, true)
  assert.deepEqual(phone.calls.slice(5), ['app_watch_status', 'app_scout', 'app_watch_status'])
})

test('Pulse · stop if any check failed, even when the summary says passed', async () => {
  const phone = fixture(true)
  await assert.rejects(propose(phone), /six checks/)
  assert.deepEqual(phone.calls, ['app_scout', 'app_make', 'app_test'])
})

test('Pulse · never replace a different app or treat timeout as approval', async () => {
  const other = { privateApps: [{ name: 'MOBYLAH Pulse', version: 'other' }] }
  await assert.rejects(propose({ call: async () => other }), /different app/)
  const phone = fixture()
  await assert.rejects(waitForStart(phone, phone.appId, Date.now() - 1), /not confirmed/)
  assert.deepEqual(phone.calls, [])
})
