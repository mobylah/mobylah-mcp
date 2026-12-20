// Run from a private terminal. No argument only verifies the public listing and MCP schemas.
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { Mobylah } from '../../src/client.mjs'
import { create, version } from './packline.mjs'

export const listing = 'mobylah.packline'
export const sample = 'ref,sku,delta\nDELIVERY-1,TEE,12\nORDER-1,TEE,-8\nORDER-1,TEE,-8\nORDER-2,TEE,-7'
const required = ['store_search', 'store_describe', 'app_install_live', 'app_live_status',
  'apps_list', 'app_use', 'app_schedule', 'app_trigger', 'app_scout', 'app_make', 'app_test', 'app_install', 'app_publish']

export function verify(items, tools) {
  const rows = items.filter(x => x.id === listing)
  const spec = rows[0]?.liveApp
  if (rows.length !== 1 || rows[0].plan !== 'free' || rows[0].name !== 'Packline' ||
      spec?.digest !== version || spec.tests !== 7 || spec.live?.length !== 1 || spec.live[0] !== 'liveState')
    throw Error('Store listing differs from this example. Review the code before continuing.')
  if (required.some(name => !tools.some(tool => tool.name === name)))
    throw Error('Live Apps tools unavailable on this connection.')
}

export async function check(phone) {
  const res = await fetch('https://mobylah.com/api/store', {
    credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw Error('Store unavailable.')
  verify((await res.json()).items, await phone.tools())
}

// Ask for a fresh install only if the exact reviewed version is missing.
// Approval is a separate action on the recipient's phone.
export async function install(phone, review) {
  const { listings = [] } = await phone.call('store_search', { query: 'Packline' })
  if (!listings.some(x => x.appId === listing && x.service)) throw Error('Packline not found.')
  const target = await phone.call('store_describe', { appId: listing })
  if (!target.service || target.version !== version || target.price !== 'Free' || target.appId !== listing)
    throw Error('Unexpected version or price. No install requested.')
  if (!target.installed) {
    const pending = await phone.call('app_install_live', { appId: listing, version })
    if (pending.status !== 'pending' || !pending.id) throw Error('Expected a review on the phone.')
    await review()
    const decision = await phone.call('app_live_status', { id: pending.id })
    if (decision.status !== 'installed' || decision.listing !== listing || decision.listingVersion !== version)
      throw Error('Installation was not confirmed. Review My phone before continuing.')
  }
  const { apps } = await phone.call('apps_list')
  const item = apps.find(a => a.listing === listing && a.listingVersion === version && a.service)
  const id = item?.appId?.match(/^local\.([0-9a-f]{32})$/)?.[1]
  if (!id || item.tool?.name !== 'app_local_' + id) throw Error('Pair again with Use Live Apps enabled.')
  const current = await phone.call('app_live_status', { id: item.appId })
  if (current.appId !== item.appId || current.version !== item.version ||
      !Number.isSafeInteger(current.run) || current.run < 0) throw Error('Check the installation on My phone.')
  return { ...item, run: current.run }
}

// Only queue synthetic data against a fresh, pinned installation.
export async function schedule(phone, item, review) {
  if (item.listing !== listing || item.listingVersion !== version || item.run !== 0)
    throw Error('Use an empty Packline installation for the scheduled sample.')
  const current = await phone.call('app_live_status', { id: item.appId })
  if (current.appId !== item.appId || current.version !== item.version || current.run !== 0 ||
      current.queue?.status === 'active' || current.trigger?.status === 'active') throw Error('The ledger is in use. No sample data sent.')
  const batches = [1, 2, 3].map(i => ({
    batch: readFileSync(new URL('./sample/batch-' + i + '.csv', import.meta.url), 'utf8'),
  }))
  batches.push({ batch: 'STOCK' })
  const pending = await phone.call('app_schedule', {
    appId: item.appId, expectedRun: 0, batches, saveReport: true, delaySeconds: 12, everySeconds: 10,
  })
  if (!pending.id || pending.status !== 'pending') throw Error('Check the schedule in My phone.')
  await review()
  const accepted = await phone.call('app_live_status', { id: pending.id })
  if (accepted.status !== 'scheduled' || accepted.appId !== item.appId || accepted.queue?.total !== 4)
    throw Error('Schedule not confirmed. Check the phone before trying again.')
  return accepted.queue
}

// Owner approves one bounded rule in the phone. The client never reads the file.
export async function trigger(phone, item, review) {
  if (item.listing !== listing || item.listingVersion !== version || item.run !== 0 ||
      !/^local\.[a-f0-9]{32}$/.test(item.appId) || !item.version || item.service !== true)
    throw Error('Use an empty Packline installation for the upload example.')
  const current = await phone.call('app_live_status', { id: item.appId })
  if (current.appId !== item.appId || current.version !== item.version || current.run !== 0 ||
      current.queue?.status === 'active' || current.trigger?.status === 'active')
    throw Error('The ledger is in use. No trigger requested.')
  const rule = { appId: item.appId, expectedRun: 0, field: 'batch', fileType: 'csv',
    prefix: 'orders-', hours: 1, constants: {}, saveReport: true }
  const pending = await phone.call('app_trigger', rule)
  if (!pending.id || pending.status !== 'pending') throw Error('Check the trigger in My phone.')
  await review()
  const accepted = await phone.call('app_live_status', { id: pending.id })
  const t = accepted.trigger
  if (accepted.status !== 'enabled' || accepted.appId !== item.appId || t?.status !== 'active' ||
      t.appId !== item.appId || t.prefix !== rule.prefix || t.field !== rule.field ||
      t.fileType !== rule.fileType || t.saveReport !== true || !Number.isSafeInteger(t.until))
    throw Error('Trigger not confirmed. Review File triggers in My phone before uploading.')
  return t
}

// Never inject orders into an existing ledger. A STOCK request still saves a new result.
export async function run(phone, item) {
  const inputs = { batch: item.run === 0 ? sample : 'STOCK', expectedRun: item.run, saveReport: true }
  const reply = await phone.call('app_use', { tool: item.tool.name, inputs })
  if (reply.appId !== item.appId || reply.version !== item.version || reply.run !== item.run + 1 ||
      reply.execution !== 'mobylah_server' || reply.report?.savedTo !== 'Files')
    throw Error('Unexpected result. Check My phone before sending another batch.')
  return reply
}

async function main(args) {
  const [mode = '--verify'] = args
  if (args.length > 1 || !['--verify', '--use', '--build', '--schedule', '--trigger'].includes(mode))
    throw Error('Usage: npm run live-apps [-- --verify|--use|--build|--schedule|--trigger]')
  const build = mode === '--build'
  if (mode !== '--verify' && (!process.stdin.isTTY || !process.stdout.isTTY))
    throw Error('Run the interactive example in a private terminal.')
  const phone = new Mobylah()
  let terminal
  try {
    await phone.connect()
    await check(phone)
    console.log('Packline · free · 7 checks · matching fields and code\n' + version)
    if (mode === '--verify') return
    terminal = createInterface({ input: process.stdin, output: process.stdout })
    const confirm = async text => {
      if ((await terminal.question(text + ' Type yes to continue: ')).trim() !== 'yes')
        throw Error('Stopped. Review pending requests on the phone.')
    }
    console.log('Open https://mobylah.com/my-phone#connect and sign in. Keep this tab open.')
    console.log('Select Store and ' + (build ? 'Build private apps' : 'Use Live Apps') + '. Approve this code:', await phone.pair())
    if (build) {
      await confirm('After pairing, create and test Packline Lab and install it privately?')
      const { report } = await create(phone)
      console.log('Private installation complete · ' + report.tests.length + ' checks passed. Nothing published.')
      return
    }
    await confirm('After pairing, find Packline and request a free install if needed?')
    const item = await install(phone, async () => {
      await confirm('Review the source and approve the free install on My phone. Finished?')
      await sleep(350)
    })
    if (mode === '--trigger') {
      await confirm('Ask Packline to process new orders-*.csv uploads for up to one hour and save each report?')
      const rule = await trigger(phone, item, async () => {
        await confirm('Review the filename filter, destination and expiry on the phone. Did you approve?')
        await sleep(350)
      })
      console.log('Enabled until ' + new Date(rule.until).toISOString() + ' or sign-out.')
      console.log('After this client exits, upload examples/live-apps/sample/orders-tour.csv at https://mobylah.com/my-phone#files')
      console.log('Wait for the saved confirmation, then close the tab. Check Files for the report. Stop in File triggers.')
      return
    }
    if (mode === '--schedule') {
      if (item.run !== 0) throw Error('Use an empty copy. The example never adds to an existing ledger.')
      await confirm('Propose three sample order batches followed by stock totals and save four CSVs?')
      const queue = await schedule(phone, item, async () => {
        await confirm('Check all four inputs on the phone. Did you approve the schedule?')
        await sleep(350)
      })
      console.log('Approved. First run from ' + new Date(queue.nextAt).toISOString())
      console.log('You can close the tab. Stay signed in. Open Packline → Queue to check progress or stop.')
      return
    }
    await confirm(item.run === 0
      ? 'Record the example TEE orders on the empty ledger and save a CSV?'
      : 'Save a new STOCK result and CSV? This replaces the last result and keeps the inventory unchanged.')
    const reply = await run(phone, item)
    console.log('Run ' + reply.run + ' saved. Open My phone → Files for the CSV.')
    console.log(JSON.stringify(reply.result.metrics))
  } finally {
    terminal?.close()
    await phone.close()
  }
}
if (import.meta.main) main(process.argv.slice(2)).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
