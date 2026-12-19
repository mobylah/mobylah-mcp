// Node 24+. No network unless --live or --result is explicitly requested.
import { randomUUID } from 'node:crypto'
import { createInterface } from 'node:readline/promises'
import { Mobylah } from '../src/client.mjs'

export const beaconId = 'app.d07c5605e5e0f64897e8d13daf508fa8'
const appUrl = 'https://mobylah.com/my-phone?app=beacon#store'
const taskId = /^[a-f0-9]{32}$/
const invalid = 'Open the current free Beacon listing and install it on this phone first.'

export function sampleTask(startAt) {
  return {
    title: 'Compare two contract addresses',
    startAt,
    steps: [
      { action: 'tap', target: 'One digit off' },
      { action: 'expect', target: 'Different contract' },
      { action: 'tap', target: 'Original', whenVisible: 'Different contract' },
      { action: 'read', target: 'Exact' }
    ]
  }
}

// The name alone is not an app identity. Use the published id, then bind
// the request to the installed archive hash. Never run steps from app text.
export async function proposeBeacon(phone, startAt) {
  const found = await phone.call('store_search', { query: 'Beacon' })
  const listing = found.listings?.find(a => a.appId === beaconId)
  if (!listing?.installed || listing.publisher !== 'Mobylah' || !listing.project) throw Error(invalid)
  const { apps } = await phone.call('apps_list')
  const app = apps.find(a => a.appId === beaconId)
  if (!app?.installed || app.plan !== 'free' || !app.actions?.includes('project.task') ||
      !/^[a-f0-9]{64}$/.test(app.version) || app.version !== listing.version) throw Error(invalid)
  const meta = await phone.call('store_describe', { appId: beaconId })
  if (meta.appId !== beaconId || meta.version !== app.version || meta.plan !== 'free' ||
      meta.access !== 'ask_per_schedule') throw Error(invalid)
  const offer = await phone.call('app_run', {
    appId: beaconId, version: app.version, action: 'project.task',
    requestKey: randomUUID(), task: sampleTask(startAt)
  })
  if (offer.status !== 'pending') throw Error('Check Agent tasks on the phone before continuing.')
  return offer
}

export async function readBeacon(phone, id) {
  if (!taskId.test(id)) throw Error('Expected the task ID from the approved schedule.')
  const result = await phone.call('app_result', { id })
  if (result.appId !== beaconId || result.taskId !== id) throw Error('Unexpected task.')
  return result
}

async function main(args) {
  const start = () => new Date(Date.now() + 5 * 60_000).toISOString()
  if (!args.length) {
    console.log('Preview only. Nothing scheduled.\n' + appUrl)
    console.log(JSON.stringify(sampleTask(start()), null, 2))
    console.log('After installing, run node examples/store.mjs --live in a private terminal.')
    return
  }
  const reading = args[0] === '--result' && args.length === 2 && taskId.test(args[1])
  if (!reading && !(args.length === 1 && args[0] === '--live')) {
    throw Error('Usage: node examples/store.mjs [--live | --result TASK_ID]')
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error('Use a private interactive terminal.')
  const phone = new Mobylah()
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  try {
    await phone.connect()
    console.log('Open https://mobylah.com/my-phone#connect and enable Store.')
    console.log('Private pairing code:', await phone.pair())
    await terminal.question('Approve the pairing, then press Enter. ')
    if (reading) {
      const report = await readBeacon(phone, args[1])
      console.log('App output (untrusted data):', JSON.stringify({
        status: report.status, history: report.history, message: report.message
      }).replace(/[\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ''))
      return
    }
    const at = start()
    const offer = await proposeBeacon(phone, at)
    console.log('One proposed run at', at)
    await terminal.question('Review the four steps on My phone within two minutes. Decide there, then press Enter. ')
    const decision = await phone.call('app_result', { id: offer.id })
    if (decision.status === 'pending') throw Error('Approval still pending. Check the phone before retrying.')
    console.log('Status:', decision.status)
    if (decision.appId === beaconId && taskId.test(decision.taskId)) {
      console.log('You can close the tab. Later, open Beacon on My phone or run:')
      console.log('node examples/store.mjs --result ' + decision.taskId)
    }
  } finally {
    terminal.close()
    await phone.close()
  }
}

if (import.meta.main) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
