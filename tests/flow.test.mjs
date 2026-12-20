import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import tools from '../docs/tools.json' with { type: 'json' }
import { summarize, flowApp } from '../examples/flow/app.mjs'
import events from '../examples/flow/events.json' with { type: 'json' }
import { propose, contract, replay, settings, waitForStart } from '../examples/flow/run.mjs'

for (const { label, inputs, expect } of flowApp().tests) {
  test('Flow · ' + label, () => {
    const actual = summarize(inputs)
    for (const [key, value] of Object.entries(expect)) assert.deepEqual(actual[key], value)
  })
}

test('Flow · both buys are below the threshold, one combined alert, no duplicate', () => {
  const rows = replay()
  assert.deepEqual(rows.map(x => x.notify), [false, true])
  assert.equal(rows[1].headline, '787,793.69 MOBYLAH bought')
  assert.equal(rows[1].metrics['ETH paid'], '0.016')
  assert.equal(rows[1].metrics.Trades, 2)
  assert.deepEqual(replay(settings, [events[0], ...events]), rows)
  assert.deepEqual(replay({ ...settings, minimum: String(800000n * 10n ** 18n) }).map(x => x.notify), [false, false])
})

test('Flow · independent wallets and direction, exact window expiry', () => {
  assert.equal(replay(settings, [events[0], { ...events[1], wallet:'0x'+'b'.repeat(40) }])[1].notify, false)
  assert.equal(replay({ ...settings, minutes: 1 })[1].metrics.Trades, 1)
  assert.deepEqual(replay({ ...settings, direction: 'sell' }), [])
  assert.equal(replay(settings, [events[0], { ...events[1], kind: 'transfer' }]).length, 1)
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
        assert.deepEqual(args, { appId, contract, wallet: '', hours: 1, mode: 'match', inputs: settings })
        return { status: 'pending', until: Date.now() + 120_000 }
      }
      assert.equal(name, 'app_watch_status')
      return { status: 'active', startBlock: 142538038 }
    }
  }
}

test('Flow · approval is separate, and an active watch is reused', async () => {
  const phone = fixture()
  const { appId, request } = await propose(phone)
  assert.equal(request.status, 'pending')
  assert.deepEqual(phone.calls, ['app_scout', 'app_make', 'app_test', 'app_install', 'app_watch'])
  const status = await waitForStart(phone, appId, request.until)
  assert.equal(status.startBlock, 142538038)
  assert.equal((await propose(phone)).reused, true)
  assert.deepEqual(phone.calls.slice(5), ['app_watch_status', 'app_scout', 'app_watch_status'])
})

test('Flow · stop if any check failed, even when the summary says passed', async () => {
  const phone = fixture(true)
  await assert.rejects(propose(phone), /six checks/)
  assert.deepEqual(phone.calls, ['app_scout', 'app_make', 'app_test'])
})

test('Flow · never replace a different app or treat timeout as approval', async () => {
  const other = { privateApps: [{ name: 'Flow Lab', version: 'other' }] }
  await assert.rejects(propose({ call: async () => other }), /different app/)
  const phone = fixture()
  await assert.rejects(waitForStart(phone, phone.appId, Date.now() - 1), /not confirmed/)
  assert.deepEqual(phone.calls, [])
})
