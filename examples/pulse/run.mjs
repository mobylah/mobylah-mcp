import { createHash } from 'node:crypto'
import { createInterface } from 'node:readline/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { Mobylah, modern } from '../../src/client.mjs'
import { pulseApp, report } from './app.mjs'
import events from './events.json' with { type: 'json' }

export const contract = '0xeb21d3e922f1b72f33b3a9a591d3df6696dca6e8'

export function replay() {
  return events.map(event => report({ mobylahPulse: JSON.stringify(event), minimum: '0' }))
}

// Keep the app and two independent test cases separate until app_test.
export async function propose(phone) {
  const app = pulseApp()
  const checks = app.tests.splice(4)
  const version = createHash('sha256').update(JSON.stringify(app)).digest('hex')
  const { scan, privateApps } = await phone.call('app_scout', {
    goal: 'Monitor MOBYLAH buys, sells and transfers on Robinhood Chain.'
  })
  let target = privateApps.find(item => item.name === app.name)
  const reused = !!target
  if (!target) {
    const { draft, version: revision } = await phone.call('app_make', {
      scan, gap: 'I need wallet and ETH details from verified swaps, not raw transfer counts.', app
    })
    if (revision !== version) throw Error('Unexpected draft version. Check the phone.')
    const result = await phone.call('app_test', { draft, checks })
    if (!result.passed || result.tests.length !== 6 || !result.tests.every(t => t.ok === true)) {
      throw Error('Pulse did not pass all six checks. No install requested.')
    }
    target = await phone.call('app_install', { draft })
  }
  const { appId } = target
  if (target.version !== version || !target.private || !/^local\.[0-9a-f]{32}$/.test(appId)) {
    throw Error('A different app has this name. Check My phone before continuing.')
  }
  if (reused) {
    const status = await phone.call('app_watch_status', { appId })
    if (status.status === 'active') return { appId, reused, request: status }
  }
  const request = await phone.call('app_watch', {
    appId, contract, mode: 'match', hours: 1, wallet: '', inputs: { minimum: '0' }
  })
  if (request.status !== 'pending') throw Error('Check the watch request on the phone.')
  return { appId, reused, tests: reused ? undefined : 6, request }
}

export async function waitForStart(phone, appId, until) {
  const deadline = Math.min(until, Date.now() + 120_000)
  while (Date.now() < deadline) {
    const s = await phone.call('app_watch_status', { appId })
    if (s.status === 'active' && Number.isSafeInteger(s.startBlock)) return s
    await delay(3_000)
  }
  throw Error('Activation was not confirmed. Check Live before requesting another watch.')
}

async function main() {
  const args = process.argv.slice(2)
  if (args.length === 0) {
    console.log('Offline replay of four recorded Robinhood Chain events.')
    for (const row of replay()) {
      console.log('\n' + row.headline)
      for (const [key, value] of Object.entries(row.metrics)) console.log(key, value)
      console.log('https://robin.etherscan.io/tx/' + row.sourceLog.split(':')[0])
    }
    return
  }
  if (args.length !== 1 || args[0] !== '--live' || !process.stdin.isTTY || !process.stdout.isTTY) {
    throw Error('Use npm run pulse -- --live in a private terminal to request a watch.')
  }
  const phone = new Mobylah({ protocolVersion: modern })
  const input = createInterface({ input: process.stdin, output: process.stdout })
  try {
    await phone.connect()
    console.log('Sign in at https://mobylah.com/my-phone#connect and keep it open.')
    console.log('Enable Store and Build private apps. Approve this code', await phone.pair())
    const answer = await input.question('Install or reuse MOBYLAH Pulse and request a one-hour watch for all wallets? Type yes to proceed. ')
    if (answer.trim() !== 'yes') return
    const { appId, reused, request } = await propose(phone)
    console.log(reused ? 'Found the matching app.' : 'Six checks passed. Pulse installed.')
    if (request.status === 'pending') {
      console.log('Review on My phone. Choose whether to show amounts and abbreviated addresses in push alerts. Approve within two minutes.')
    } else {
      console.log('A watch is already active. Keeping its current settings.')
    }
    const status = await waitForStart(phone, appId, request.until)
    console.log('Active from block', status.startBlock, '· Push', status.alerts ? 'on' : 'off')
    console.log('You can close the tab. To stop the watch, open the app and select Live.')
  } finally {
    input.close()
    await phone.close()
  }
}
if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
