import { createInterface } from 'node:readline/promises'
import { Mobylah, modern } from '../../src/client.mjs'

const listing = 'mobylah.upgraderadar'
const query = 'microsoft/playwright'
const amount = 500
const cadence = 1440
const key = s => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s)

export async function reviewReport(phone, decide = async () => false) {
  const { apps } = await phone.call('apps_list')
  const copies = Array.isArray(apps) ? apps.filter(x => x?.listing === listing) : []
  const [app] = copies
  if (copies.length !== 1 || !app.service || app.installed !== true || app.readOnly ||
      typeof app.appId !== 'string' || !/^local\.[0-9a-f]{32}$/.test(app.appId))
    throw Error('Select one installed copy of Upgrade Radar.')
  const quote = await phone.call('paid_quote', { appId: app.appId, query })
  if (quote?.listing !== listing || quote.query !== query || quote.source !== 'github' ||
      quote.amount !== amount || quote.unit !== 'MOBYLAH' || !key(quote.quote) ||
      !Number.isSafeInteger(quote.until) || quote.until <= Date.now())
    throw Error('Unexpected price, task or quote.')
  const request = { listing, query, amount, unit: 'MOBYLAH', everyMinutes: cadence }
  if (await decide({ ...request }) !== true) return { ...request, state: 'quote only', charged: 0 }
  if (quote.until <= Date.now()) throw Error('Quote expired.')
  const proposal = await phone.call('paid_schedule', {
    quote: quote.quote, amount, everyMinutes: cadence,
  })
  if (proposal?.state !== 'pending' || proposal.charged !== 0 || proposal.amount !== amount ||
      proposal.unit !== 'MOBYLAH' || proposal.everyMinutes !== cadence || !key(proposal.plan))
    throw Error('Check the proposal on the phone before retrying.')
  return { ...request, state: 'pending owner approval', charged: 0 }
}

// The offline example uses only local objects. It cannot pair, authorize a budget or pay.
export function offline() {
  const quote = 'b'.repeat(32)
  return reviewReport({ async call(name) {
    if (name === 'apps_list') return { apps: [{ appId: 'local.' + 'a'.repeat(32), installed: true, listing, service: true }] }
    if (name === 'paid_quote') return { listing, query, amount, unit: 'MOBYLAH', source: 'github', quote, until: Date.now() + 120000 }
    if (name === 'paid_schedule') return { state: 'pending', charged: 0, amount, unit: 'MOBYLAH', everyMinutes: cadence, plan: 'c'.repeat(32) }
    throw Error('Unsupported operation.')
  } }, async () => true)
}

async function main(args) {
  if (!args.length) return console.log('Offline example', await offline())
  if (args.length !== 1 || !['--quote', '--propose'].includes(args[0]) ||
      !process.stdin.isTTY || !process.stdout.isTTY) throw Error('Use a private interactive terminal.')
  const ui = createInterface({ input: process.stdin, output: process.stdout })
  const phone = new Mobylah({ protocolVersion: modern })
  try {
    await phone.connect()
    console.log('Select only Upgrade Radar on https://mobylah.com/my-phone#connect')
    console.log('This connection requires spending permission. Set a session budget of 500 MOBYLAH. MCP cannot withdraw funds.')
    console.log('Private one-time pairing code', await phone.pair())
    await ui.question('Press Enter after pairing on your phone. ')
    const result = await reviewReport(phone, async () => {
      if (args[0] !== '--propose') return false
      return await ui.question('Ask for a daily Playwright check at 500 MOBYLAH per saved report? Type PROPOSE to request review. ') === 'PROPOSE'
    })
    console.log(result)
    if (result.state === 'pending owner approval') console.log('Review or decline in Task balance → Autopay. Your approval there allows real background spending.')
  } finally {
    ui.close()
    await phone.close()
  }
}

if (import.meta.main) main(process.argv.slice(2)).catch(() => {
  console.error('Check the connection, selected app, price and pending requests on your phone before retrying.')
  process.exitCode = 1
})
