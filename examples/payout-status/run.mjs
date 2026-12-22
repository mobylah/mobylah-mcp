import { pathToFileURL } from 'node:url'

const url = 'https://mobylah.com/task-status'

export function describe(data) {
  if (data?.status !== 'ready' || data.withdrawals !== true || data.externalPayouts !== true ||
      data.earningsOnly !== true || data.automaticChecks !== true) return 'unavailable'
  if (['1.68', '1.69', '1.70', '1.71', '1.72', '1.73'].includes(data.version)) {
    if (data.recipientConsent !== true || data.withdrawalFunding !== 'ready' ||
        data.withdrawalMinimum !== 500 || data.withdrawalMaximum !== null ||
        data.manualApproval !== false || data.automaticPayouts !== true) return 'unavailable'
    return 'automatic'
  }
  if (data.manualApproval === true && data.automaticPayouts === false) return 'manual'
  if (data.manualApproval === false && data.automaticPayouts === true) return 'automatic'
  return 'unavailable'
}

const budgetVersions = ['1.72', '1.73']

function hasBudget(data, r) {
  if (!budgetVersions.includes(data?.version) || r?.mode !== 'budget' ||
      r.budget !== 10000 || r.limit !== 500 || typeof r.remaining !== 'string' ||
      !/^(0|[1-9][0-9]{0,4})(?:\.[0-9]{1,18})?$/.test(r.remaining) ||
      !Number.isSafeInteger(r.refills) || r.refills < 0) return false
  const unit = 10n ** 18n
  const [units, decimals = ''] = r.remaining.split('.')
  const spent = (10000n - BigInt(units)) * unit - BigInt(decimals.padEnd(18, '0'))
  const count = BigInt(r.refills)
  if (spent < count || spent > count * 500n * unit) return false
  if (r.stage === 'spent' && spent !== 10000n * unit) return false
  if (r.stage === 'armed' && spent === 10000n * unit) return false
  return ['idle', 'checking', 'unused', 'verified', 'complete', 'failed'].includes(r.reconciliation) &&
    ['revoke_previous', 'awaiting_approval', 'approval_pending', 'check_allowance', 'relay_gas',
      'armed', 'pending', 'spent', 'paused', 'stopped', 'checking', 'revoked'].includes(r.stage) &&
    r.transfersEnabled === (r.stage === 'armed')
}

// A withdrawal and an internal refill are different operations.
export function refillStatus(data) {
  const r = data?.refill
  const observe = data?.version === '1.69' && r?.mode === 'observe' && r.transfersEnabled === false
  const paired = data?.version === '1.71' && ['idle', 'checking', 'unused', 'verified', 'complete', 'failed'].includes(r?.reconciliation)
  const pilot = (data?.version === '1.70' || paired) && r?.mode === 'single' && r.limit === 500 &&
    ['awaiting_gas', 'deploying', 'awaiting_approval', 'approval_pending', 'check_allowance', 'relay_gas',
      'armed', 'pending', 'spent', 'paused', 'stopped', 'checking'].includes(r.stage) &&
    r.transfersEnabled === (r.stage === 'armed' && (!paired || r.reconciliation === 'idle'))
  if ((!observe && !pilot && !hasBudget(data, r)) || r.gas !== 'manual' ||
      r.policy !== 'requests' || r.asset !== 'MOBYLAH') return 'unknown'
  if (data.status !== 'ready' || data.earningsOnly !== true || data.recipientConsent !== true) return 'unavailable'
  return ['covered', 'checking', 'paused', 'gas', 'shortfall', 'needed'].includes(r.status)
    ? r.status : 'unknown'
}

export function checkOnly(data) {
  const check = data?.payoutPilot
  if (describe(data) !== 'manual' || check?.mode !== 'check_only' ||
      check.amount !== 500 || check.transfersEnabled !== false) return 'unknown'
  if (check.walletVerified === true) return 'verified'
  if (check.walletVerified === false) return 'waiting'
  return 'unknown'
}

export function rehearsal(data) {
  if (checkOnly(data) !== 'verified') return 'unknown'
  if (data.signatureCheck === true) return 'message verified'
  if (data.signatureCheck === false) return 'waiting'
  return 'unknown'
}

// Service capability only. Never infer that a particular person has a hold.
export function preparation(data) {
  if (data?.preparationOnly !== true || checkOnly(data) === 'unknown') return 'unknown'
  return 'hold only'
}

export function firstPayout(data) {
  if (data?.firstPayout !== 'check_only' || preparation(data) !== 'hold only') return 'unknown'
  return 'check only'
}

// The public API can advertise a capability without disclosing any wallet activity.
export function fundingCheck(data) {
  if (firstPayout(data) !== 'check only' || data?.fundingCheck !== 'balance_check_only' ||
      data.confirmations !== 7 || rehearsal(data) !== 'message verified') return 'unknown'
  return 'balance check only'
}

export function oneTimeWithdrawal(data) {
  return describe(data) === 'manual' && data?.privateWithdrawal === 'one_signed_request' &&
    data.version === '1.67' && data.min === 500 && data.confirmations === 7
    ? 'one private instruction' : 'unknown'
}

async function snapshot(request = fetch) {
  const res = await request(url, {
    method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store',
    signal: AbortSignal.timeout(10000)
  })
  if (!res.ok) throw Error('Cannot confirm payout status.')
  return res.json()
}

export async function readStatus(request = fetch) {
  return describe(await snapshot(request))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  if (args.length > 1 || args.length === 1 && args[0] !== '--live') {
    throw Error('Use no arguments for the offline example or pass --live to read the public status.')
  }
  const data = args.length ? await snapshot() : {
    status: 'ready', withdrawals: true, externalPayouts: true, earningsOnly: true,
    automaticChecks: true, manualApproval: false, automaticPayouts: true,
    version: '1.73', refill: { mode: 'budget', budget: 10000, remaining: '10000', refills: 0, stage: 'revoke_previous', reconciliation: 'idle', limit: 500, policy: 'requests', asset: 'MOBYLAH', gas: 'manual', transfersEnabled: false, status: 'covered' },
    recipientConsent: true, withdrawalFunding: 'ready',
    withdrawalMinimum: 500, withdrawalMaximum: null
  }
  const mode = describe(data)
  console.log(args.length ? 'Public service' : 'Offline example')
  console.log({
    manual: 'Mobylah checks earnings automatically. A reviewer signs public payouts.',
    automatic: ['1.68', '1.69', '1.70', '1.71', '1.72', '1.73'].includes(data.version)
      ? 'Automatic withdrawals from 500 MOBYLAH. The earning wallet signs each request. Mobylah pays gas.'
      : 'Automatic payouts for eligible requests.',
    unavailable: 'Cannot confirm an active payout method. Check Task balance.'
  }[mode])
  const funding = refillStatus(data)
  if (funding !== 'unknown' && funding !== 'unavailable') {
    const note = budgetVersions.includes(data.version)
      ? data.refill.remaining + ' of 10,000 MOBYLAH remaining · up to 500 per refill · ' + data.refill.stage.replaceAll('_', ' ') + '.'
      : ['1.70', '1.71'].includes(data.version)
      ? 'One refill up to 500 MOBYLAH · ' + data.refill.stage.replaceAll('_', ' ') + '.'
      : 'Monitoring only. Automatic refills are off.'
    console.log('Payout reserve · ' + funding + '. ' + note + ' ETH is funded manually.')
    if (data.version === '1.71' || budgetVersions.includes(data.version)) {
      console.log('Refill reconciliation · ' + data.refill.reconciliation + '. Check your own receipt in Withdraw earnings.')
    }
  }
  if (oneTimeWithdrawal(data) === 'one private instruction') {
    console.log('Private pilot · One invited author can sign a separate withdrawal for 500 MOBYLAH. Payment status is private.')
  } else if (fundingCheck(data) === 'balance check only') {
    console.log('Private pilot · Seven-block balance check and repeat simulation for 500 MOBYLAH. Transfers disabled.')
  } else if (firstPayout(data) === 'check only') {
    console.log('Private pilot · The 500 MOBYLAH draft cannot sign or send a transfer.')
  } else if (preparation(data) === 'hold only') {
    console.log('Private pilot · A 500 MOBYLAH hold cannot trigger a transfer.')
  }
  if (rehearsal(data) === 'message verified') {
    console.log('The separate wallet signed a check message. Funding and transfer status are private.')
  } else if (checkOnly(data) === 'verified') {
    console.log('Separate wallet verified. The 500 MOBYLAH check cannot send funds.')
  } else if (checkOnly(data) === 'waiting') {
    console.log('Waiting for proof of the separate wallet. The check cannot send funds.')
  }
}
