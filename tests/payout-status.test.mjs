import { test } from 'node:test'
import assert from 'node:assert/strict'
import { refillStatus, oneTimeWithdrawal, describe, readStatus, checkOnly, rehearsal, preparation, firstPayout, fundingCheck } from '../examples/payout-status/run.mjs'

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

test('a check message alone never proves payment or changes manual approval', () => {
  const data = { ...manual, payoutPilot: { mode: 'check_only', amount: 500, walletVerified: true, transfersEnabled: false } }
  assert.equal(rehearsal(data), 'unknown')
  assert.equal(rehearsal({ ...data, signatureCheck: false }), 'waiting')
  const ready = { ...data, signatureCheck: true }
  assert.equal(rehearsal(ready), 'message verified')
  assert.equal(describe(ready), 'manual')
  assert.equal(rehearsal({ ...ready, signatureCheck: 'true' }), 'unknown')
  assert.equal(rehearsal({ ...ready, status: 'paused' }), 'unknown')
  for (const change of [{ amount: 501 }, { transfersEnabled: true }, { walletVerified: false }]) {
    assert.equal(rehearsal({ ...ready, payoutPilot: { ...data.payoutPilot, ...change } }), 'unknown')
  }
})
test('preparation is a capability only and fails closed for conflicting status', () => {
  const pilot = { mode: 'check_only', amount: 500, walletVerified: true, transfersEnabled: false }
  const data = { ...manual, preparationOnly: true, payoutPilot: pilot }
  assert.equal(preparation(data), 'hold only')
  assert.equal(preparation({ ...data, signatureCheck: true }), 'hold only')
  assert.equal(preparation({ ...data, payoutPilot: { ...pilot, walletVerified: false } }), 'hold only')
  for (const preparationOnly of [undefined, false, 1, 'true']) {
    assert.equal(preparation({ ...data, preparationOnly }), 'unknown')
  }
  for (const change of [{ status: 'paused' }, { automaticPayouts: true }, { earningsOnly: false },
    { manualApproval: false }, { payoutPilot: { ...pilot, transfersEnabled: true } },
    { payoutPilot: { ...pilot, amount: 499 } }, { payoutPilot: null }]) {
    assert.equal(preparation({ ...data, ...change }), 'unknown')
  }
})
test('one private draft is never evidence of payment or authority to send', () => {
  const check = { mode: 'check_only', amount: 500, walletVerified: true, transfersEnabled: false }
  const base = { ...manual, preparationOnly: true, payoutPilot: check, firstPayout: 'check_only' }
  assert.equal(firstPayout(base), 'check only')
  assert.equal(describe(base), 'manual')
  for (const value of [undefined, true, false, 'live', 'paid']) {
    assert.equal(firstPayout({ ...base, firstPayout: value }), 'unknown')
  }
  for (const change of [{ automaticPayouts: true }, { preparationOnly: false },
    { payoutPilot: { ...check, transfersEnabled: true } }, { status: 'paused' }]) {
    assert.equal(firstPayout({ ...base, ...change }), 'unknown')
  }
})
test('funding mode is only a capability, independent of individual balances and payments', () => {
  const data = { ...manual, firstPayout: 'check_only', preparationOnly: true, signatureCheck: true,
    fundingCheck: 'balance_check_only', confirmations: 7,
    payoutPilot: { mode: 'check_only', amount: 500, walletVerified: true, transfersEnabled: false } }
  assert.equal(fundingCheck(data), 'balance check only')
  assert.equal(describe(data), 'manual')
  for (const change of [{ status: 'unavailable' }, { fundingCheck: 'funded' }, { fundingCheck: true },
    { firstPayout: undefined }, { signatureCheck: false }, { confirmations: 1 }, { confirmations: '7' },
    { automaticPayouts: true }, { manualApproval: false }, { payoutPilot: { ...data.payoutPilot, transfersEnabled: true } },
    { payoutPilot: { ...data.payoutPilot, walletVerified: false } }, { preparationOnly: false }]) {
    assert.equal(fundingCheck({ ...data, ...change }), 'unknown')
  }
  assert.equal(fundingCheck(null), 'unknown')
})

test('one private authorization does not enable public automation or establish payment', () => {
  const one = { ...manual, version: '1.67', privateWithdrawal: 'one_signed_request', min: 500, confirmations: 7 }
  assert.equal(describe(one), 'manual')
  assert.equal(oneTimeWithdrawal(one), 'one private instruction')
  for (const change of [{ min: 0 }, { automaticPayouts: true }, { privateWithdrawal: true },
    { version: '1.66' }, { confirmations: 1 }, { status: 'paused' }, { earningsOnly: false }]) {
    assert.equal(oneTimeWithdrawal({ ...one, ...change }), 'unknown')
  }
  assert.equal(oneTimeWithdrawal(null), 'unknown')
})

const earnings = {
  ...manual, version: '1.68', manualApproval: false, automaticPayouts: true,
  recipientConsent: true, withdrawalFunding: 'ready', withdrawalMinimum: 500, withdrawalMaximum: null
}

test('1.68 reports signed withdrawals only for funded automatic payouts', async () => {
  assert.equal(describe(earnings), 'automatic')
  assert.equal(oneTimeWithdrawal(earnings), 'unknown')
  assert.equal(await readStatus(async () => Response.json(earnings)), 'automatic')
})

test('1.68 stays unavailable when the wallet is waiting, paused or the policy is incomplete', () => {
  for (const withdrawalFunding of [undefined, 'checking', 'paused', 'liquidity', 'gas']) {
    assert.equal(describe({ ...earnings, withdrawalFunding }), 'unavailable')
  }
  for (const change of [{ automaticPayouts: false }, { recipientConsent: false },
    { withdrawalMinimum: 499 }, { withdrawalMaximum: 100000 }, { manualApproval: true },
    { earningsOnly: false }, { automaticChecks: false }, { status: 'paused' }]) {
    assert.equal(describe({ ...earnings, ...change }), 'unavailable')
  }
})

const observed = { ...earnings, version: '1.69', refill: {
  mode: 'observe', policy: 'requests', asset: 'MOBYLAH', status: 'covered',
  transfersEnabled: false, gas: 'manual'
} }

test('1.69 distinguishes active user payouts from observation-only treasury refills', () => {
  for (const status of ['covered', 'checking', 'paused', 'gas', 'shortfall', 'needed']) {
    const data = { ...observed, refill: { ...observed.refill, status } }
    assert.equal(describe(data), 'automatic')
    assert.equal(refillStatus(data), status)
  }
  assert.equal(describe({ ...observed, recipientConsent: false }), 'unavailable')
  assert.equal(describe({ ...observed, withdrawalFunding: 'gas' }), 'unavailable')
  assert.equal(refillStatus({ ...observed, status: 'paused' }), 'unavailable')
})
test('1.69 makes no claims about absent, inconsistent or future authorization', () => {
  assert.equal(refillStatus(earnings), 'unknown')
  for (const change of [{ transfersEnabled: true }, { mode: 'send' }, { asset: 'ETH' },
    { gas: 'automatic' }, { policy: 'inventory' }, { status: 'complete' }]) {
    assert.equal(refillStatus({ ...observed, refill: { ...observed.refill, ...change } }), 'unknown')
  }
  for (const key of Object.keys(observed.refill)) {
    assert.equal(refillStatus({ ...observed, refill: { ...observed.refill, [key]: undefined } }), 'unknown')
  }
})

const pilot170 = { ...observed, version: '1.70', refill: {
  ...observed.refill, mode: 'single', limit: 500, stage: 'awaiting_gas'
} }
test('1.70 withdrawal availability is independent of the reserve permission', () => {
  assert.equal(describe(pilot170), 'automatic')
  assert.equal(refillStatus(pilot170), 'covered')
  assert.equal(describe({ ...pilot170, recipientConsent: false }), 'unavailable')
  for (const stage of ['awaiting_approval', 'pending', 'spent', 'checking', 'relay_gas', 'stopped', 'armed']) {
    const refill = { ...pilot170.refill, stage, transfersEnabled: stage === 'armed' }
    assert.equal(refillStatus({ ...pilot170, refill }), 'covered')
    assert.equal(refillStatus({ ...pilot170, refill: { ...refill, transfersEnabled: !refill.transfersEnabled } }), 'unknown')
  }
})
test('1.70 refuses to infer a larger, recurring or unknown authority', () => {
  for (const change of [{ limit: 501 }, { limit: null }, { mode: 'recurring' }, { stage: 'done' },
    { gas: 'auto' }, { policy: 'buffer' }, { asset: 'ETH' }]) {
    assert.equal(refillStatus({ ...pilot170, refill: { ...pilot170.refill, ...change } }), 'unknown')
  }
})

const pilot171 = { ...pilot170, version: '1.71', refill: {
  ...pilot170.refill, stage: 'armed', reconciliation: 'idle', transfersEnabled: true
} }
test('1.71 keeps withdrawal availability separate from the single refill record', () => {
  assert.equal(describe(pilot171), 'automatic')
  assert.equal(refillStatus(pilot171), 'covered')
  assert.equal(describe({ ...pilot171, recipientConsent: false }), 'unavailable')
  for (const [stage, reconciliation] of [
    ['armed', 'checking'], ['armed', 'unused'], ['pending', 'checking'], ['spent', 'verified'],
    ['spent', 'complete'], ['spent', 'failed'], ['paused', 'idle']
  ]) {
    const refill = { ...pilot171.refill, stage, reconciliation, transfersEnabled: false }
    assert.equal(refillStatus({ ...pilot171, refill }), 'covered')
    assert.equal(refillStatus({ ...pilot171, refill: { ...refill, transfersEnabled: true } }), 'unknown')
  }
})
test('1.71 rejects missing, unknown or broader reserve authority', () => {
  for (const change of [{ reconciliation: undefined }, { reconciliation: 'paid' }, { mode: 'recurring' },
    { limit: 501 }, { gas: 'automatic' }, { stage: 'spent' }, { transfersEnabled: false }]) {
    assert.equal(refillStatus({ ...pilot171, refill: { ...pilot171.refill, ...change } }), 'unknown')
  }
})

const reserve172 = { ...pilot171, version: '1.72', refill: {
  ...pilot171.refill, mode: 'budget', budget: 10000, remaining: '10000', refills: 0,
  stage: 'revoke_previous', transfersEnabled: false
} }
test('1.72 keeps existing payouts available during migration and validates exact reserve amounts', () => {
  assert.equal(describe(reserve172), 'automatic')
  const read = changes => refillStatus({ ...reserve172, refill: { ...reserve172.refill, ...changes } })
  assert.equal(read({}), 'covered')
  assert.equal(read({ stage: 'armed', refills: 1, remaining: '9999.999999999999999999', transfersEnabled: true }), 'covered')
  assert.equal(read({ stage: 'spent', refills: 20, remaining: '0' }), 'covered')
  for (const change of [{ limit: 501 }, { budget: 10001 }, { transfersEnabled: true }, { refills: 1 },
    { remaining: '10000.000000000000000001' }, { remaining: '9999.90' }, { remaining: 'NaN' },
    { stage: 'armed' }, { stage: 'spent' }, { gas: 'automatic' }, { stage: 'operator' }]) {
    assert.equal(read(change), 'unknown')
  }
})

test('1.73 reports the reserve migration without disabling funded withdrawals', () => {
  const status = { ...reserve172, version: '1.73' }
  assert.equal(describe(status), 'automatic')
  assert.equal(refillStatus(status), 'covered')
  assert.equal(refillStatus({ ...status, refill: { ...status.refill, limit: 2500 } }), 'unknown')
})
