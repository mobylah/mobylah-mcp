import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describe, readStatus, checkOnly } from '../examples/payout-status/run.mjs'

const manual = {
  status: 'ready', withdrawals: true, externalPayouts: true,
  earningsOnly: true, automaticChecks: true, manualApproval: true, automaticPayouts: false
}

test('recognizes a checked request that still needs a signature', () => {
  assert.equal(describe(manual), 'manual')
  assert.equal(describe({ ...manual, manualApproval: false, automaticPayouts: true }), 'automatic')
})

test('missing or conflicting evidence does not imply automation', () => {
  for (const patch of [{ status: 'paused' }, { manualApproval: false }, { automaticPayouts: true },
    { withdrawals: false }, { earningsOnly: false }, { externalPayouts: false }, { automaticChecks: false }]) {
    assert.equal(describe({ ...manual, ...patch }), 'unavailable')
  }
  for (const field of Object.keys(manual)) {
    assert.equal(describe({ ...manual, [field]: undefined }), 'unavailable')
  }
})

test('reads the fixed public endpoint without cookies, body or redirects', async () => {
  let calls = 0
  const mode = await readStatus(async (url, options) => {
    calls++
    assert.equal(url, 'https://mobylah.com/task-status')
    assert.equal(options.method, 'GET')
    assert.equal(options.redirect, 'error')
    assert.equal(options.credentials, 'omit')
    assert.equal(options.body, undefined)
    return Response.json(manual)
  })
  assert.equal(calls, 1)
  assert.equal(mode, 'manual')
  await assert.rejects(readStatus(async () => new Response(null, { status: 503 })))
})

test('wallet identity never implies approval or a paid withdrawal', () => {
  const proposal = { mode: 'check_only', amount: 500, transfersEnabled: false, walletVerified: true }
  const read = patch => checkOnly({ ...manual, payoutPilot: { ...proposal, ...patch } })
  assert.equal(read({}), 'verified')
  assert.equal(read({ walletVerified: false }), 'waiting')
  for (const field of Object.keys(proposal)) assert.equal(read({ [field]: undefined }), 'unknown')
  for (const patch of [{ amount: 501 }, { mode: 'live' }, { transfersEnabled: true }]) {
    assert.equal(read(patch), 'unknown')
  }
  assert.equal(checkOnly({ ...manual, manualApproval: false, payoutPilot: proposal }), 'unknown')
  assert.equal(checkOnly({ ...manual, status: 'paused', payoutPilot: proposal }), 'unknown')
})
