import { pathToFileURL } from 'node:url'

const url = 'https://mobylah.com/task-status'

export function describe(data) {
  if (data?.status !== 'ready' || data.withdrawals !== true || data.externalPayouts !== true ||
      data.earningsOnly !== true || data.automaticChecks !== true) return 'unavailable'
  if (data.manualApproval === true && data.automaticPayouts === false) return 'manual'
  if (data.manualApproval === false && data.automaticPayouts === true) return 'automatic'
  return 'unavailable'
}

export async function readStatus(request = fetch) {
  const res = await request(url, {
    method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store',
    signal: AbortSignal.timeout(10000)
  })
  if (!res.ok) throw Error('Cannot confirm payout status.')
  return describe(await res.json())
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  if (args.length > 1 || args.length === 1 && args[0] !== '--live') {
    throw Error('Use no arguments for the offline example or pass --live to read the public status.')
  }
  const mode = args.length ? await readStatus() : describe({
    status: 'ready', withdrawals: true, externalPayouts: true, earningsOnly: true,
    automaticChecks: true, manualApproval: true, automaticPayouts: false
  })
  console.log(args.length ? 'Public service' : 'Offline example')
  console.log({
    manual: 'Mobylah checks earnings automatically. A reviewer must sign the transfer.',
    automatic: 'The service reports automatic payouts for eligible requests.',
    unavailable: 'Cannot confirm an active payout method. Check Task balance.'
  }[mode])
}
