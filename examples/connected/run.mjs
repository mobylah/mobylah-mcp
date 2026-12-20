// Only --connect, --worker, --watch and --show request a phone change. Pair in a private terminal.
import { createInterface } from 'node:readline/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { Mobylah } from '../../src/client.mjs'

export const listing = 'mobylah.shortlist'
export const version = 'ccbd6160e737c54721e5025ae54155e1c97aeb4d2ae104866ed3efb4ed33d153'
export const modes = ['--connect', '--worker', '--watch', '--show', '--status', '--history', '--handoff']

export function verify(items, tools) {
  const app = items.find(a => a.id === listing)
  if (app?.name !== 'Shortlist' || app.plan !== 'free' || app.liveApp?.digest !== version ||
      app.liveApp?.live?.join() !== 'liveState') throw Error('Review the new Store listing first.')
  const required = ['store_describe', 'apps_list', 'app_install_live', 'app_live_status', 'app_connect', 'app_worker', 'app_monitor', 'app_history']
  if (!required.every(t => tools.some(tool => tool.name === t))) throw Error('Phone tools unavailable.')
}

export async function check(phone) {
  const res = await fetch('https://mobylah.com/api/store', { redirect: 'error', signal: AbortSignal.timeout(12000) })
  if (!res.ok) throw Error('Cannot reach the public Store.')
  verify((await res.json()).items, await phone.tools())
}

export async function getCopy(phone, review) {
  let { apps } = await phone.call('apps_list')
  if (!apps.some(a => a.listing === listing)) {
    if (!review) throw Error('No installed Shortlist on this phone.')
    const item = await phone.call('store_describe', { appId: listing })
    if (!item.service || item.price !== 'Free' || item.version !== version || item.appId !== listing)
      throw Error('Review the latest edition before installing.')
    const pending = await phone.call('app_install_live', { appId: listing, version })
    await decision(phone, pending, 'installed', review)
    apps = (await phone.call('apps_list')).apps
  }
  const copy = apps.find(a => a.listing === listing && a.listingVersion === version && a.service)
  if (!/^local\.[a-f0-9]{32}$/.test(copy?.appId)) throw Error('This pairing needs Use Live Apps and the expected edition.')
  const state = await phone.call('app_live_status', { id: copy.appId })
  if (state.appId !== copy.appId || state.version !== copy.version || !Number.isSafeInteger(state.run))
    throw Error('Unexpected installed edition or revision.')
  return state
}

async function decision(phone, pending, expected, review) {
  if (pending.status !== 'pending' || !pending.id) throw Error('No approval request.')
  await review(expected)
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt) await sleep(500)
    const result = await phone.call('app_live_status', { id: pending.id })
    if (result.status === expected) return result
    if (result.status !== 'pending') break
  }
  throw Error('Approval was not confirmed. Inspect My phone before making another request.')
}

export function settings(state, mode) {
  if (state.run !== 0 || state.worker || state.trigger || state.queue)
    throw Error('This example needs a fresh Shortlist. Open the app to review previous checks.')
  const base = { appId: state.appId, expectedRun: 0, field: 'feed', constants: {},
    query: 'playwright', saveReport: true, everySeconds: 30 }
  if (mode === '--connect') return ['app_connect', { ...base, source: 'hn', runs: 1 }]
  if (mode === '--worker') return ['app_worker', {
    ...base, source: 'npm', runs: 2, goal: 'Find tools to control a Playwright browser via MCP or CLI'
  }]
  if (mode === '--show') return ['app_monitor', {
    ...base, source: 'hn', query: '*', filter: 'show', goal: '', minutes: 1440, everySeconds: 900, notify: false, saveReport: false
  }]
  if (mode === '--watch') return ['app_monitor', {
    ...base, source: 'hn', query: 'MCP', goal: '', minutes: 1440, everySeconds: 900, notify: false, saveReport: false
  }]
  throw Error('Unknown example mode.')
}

export async function propose(phone, state, mode, review) {
  const [name, spec] = settings(state, mode)
  const result = await decision(phone, await phone.call(name, spec), 'scheduled', review)
  const w = result.worker
  if (result.appId !== state.appId || w?.appId !== state.appId || w.status !== 'active' ||
      w.source !== spec.source || w.goal !== spec.goal || w.query !== spec.query || w.runs !== spec.runs ||
      w.field !== spec.field || w.saveReport !== spec.saveReport || w.everySeconds !== spec.everySeconds ||
      w.filter !== spec.filter || w.minutes !== spec.minutes || w.notify !== spec.notify || (name === 'app_monitor' && !Number.isSafeInteger(w.watch?.checks)) ||
      !Number.isSafeInteger(w.nextAt)) throw Error('Check the schedule on My phone.')
  return w
}

export async function history(phone, state) {
  const result = await phone.call('app_history', { id: state.appId })
  if (result?.appId !== state.appId || !Array.isArray(result.previous) || result.previous.length > 8 ||
      result.previous.some(s => !Array.isArray(s?.matches) || s.matches.length > 12))
    throw Error('Unexpected search history.')
  return result.previous
}

// Require a pairing limited to reading one installed Shortlist before fetching results.
export async function handoff(phone) {
  const { apps } = await phone.call('apps_list')
  const live = apps.filter(a => a.service)
  const [app] = live
  if (live.length !== 1 || app.listing !== listing || app.listingVersion !== version ||
      app.readOnly !== true || app.tool || !/^local\.[a-f0-9]{32}$/.test(app.appId))
    throw Error('Pair with Selected · read only and choose only Shortlist under Live Apps.')
  const id = app.appId
  const current = await phone.call('app_live_status', { id })
  if (current?.appId !== id || current.version !== app.version || !Number.isSafeInteger(current.run))
    throw Error('Check the installed copy of Shortlist.')
  const previous = await history(phone, current)
  const w = current.worker
  return { run: current.run, activeSearch: w && { source: w.source, query: w.query, filter: w.filter || 'all',
    status: w.status, checks: w.watch?.checks ?? w.history?.length, matches: w.watch?.matches ?? w.history?.flatMap(h => h.saved) },
    previous }
}

async function main(args) {
  const [mode] = args
  if (args.length > 1 || (mode && !modes.includes(mode))) throw Error('Use ' + modes.join(' or '))
  const phone = new Mobylah()
  let terminal
  try {
    await phone.connect()
    await check(phone)
    console.log('Free Shortlist edition and MCP tools verified.')
    if (!mode) return
    if (!process.stdin.isTTY) throw Error('Use a private interactive terminal.')
    terminal = createInterface({ input: process.stdin, output: process.stdout })
    async function confirm(text) {
      if ((await terminal.question(text + ' Type yes to continue. ')).trim() !== 'yes') throw Error('Stopped.')
      await sleep(300)
    }
    console.log('Open https://mobylah.com/my-phone#connect and enable Store and Use Live Apps.')
    if (mode === '--handoff') console.log('Choose Selected · read only. Select just Shortlist under Live Apps.')
    console.log('Your pairing code', await phone.pair())
    await confirm('Paired with your phone?')
    if (mode === '--handoff') {
      console.log(JSON.stringify(await handoff(phone), null, 2))
      return
    }
    const review = async expected => confirm(expected === 'installed'
      ? 'Review the free install on My phone. Approved?'
      : 'Review the source, topic, frequency and output on My phone. Approved?')
    const state = await getCopy(phone, ['--status', '--history'].includes(mode) ? null : review)
    if (mode === '--history') {
      console.log(JSON.stringify(await history(phone, state), null, 2))
      return
    }
    if (mode === '--status') {
      const w = state.worker
      console.log(JSON.stringify({ runs: state.run, status: w?.status, lastError: w?.lastError,
        watch: w?.watch && { checks: w.watch.checks, count: w.watch.count, delivery: w.watch.delivery,
          recent: w.watch.matches.map(m => ({ at: m.at, id: m.id, url: m.url })) },
        checks: w?.history.map(h => ({ at: h.at, action: h.action, items: h.saved.map(v => v.id) })) }, null, 2))
      return
    }
    const [, spec] = settings(state, mode)
    console.log(JSON.stringify({ source: spec.source, query: spec.query, filter: spec.filter, goal: spec.goal, checks: spec.runs,
      minutes: spec.minutes, everySeconds: spec.everySeconds, push: spec.notify, csv: spec.saveReport }))
    await confirm(spec.minutes ? 'Propose a silent first check and a one-day watch in the app?' : 'Propose this search with CSV reports?')
    const worker = await propose(phone, state, mode, review)
    console.log('Accepted. First check from', new Date(worker.nextAt).toISOString())
    console.log('Close the tab and stay signed in. Open Shortlist to stop or check results.')
  } finally {
    terminal?.close()
    await phone.close()
  }
}
if (import.meta.main) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1 })
